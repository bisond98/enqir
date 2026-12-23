import React, { createContext, useContext, useEffect, useState } from 'react';
import { toast } from '@/hooks/use-toast';
import { auth, functionsBaseUrl } from '@/firebase';
import { WelcomePopup } from '@/components/WelcomePopup';
import {
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  sendEmailVerification,
  sendSignInLinkToEmail,
  sendPasswordResetEmail as firebaseSendPasswordResetEmail,
  confirmPasswordReset as firebaseConfirmPasswordReset,
  updateProfile,
  deleteUser as firebaseDeleteUser,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reauthenticateWithPhoneNumber,
  User as FirebaseUser,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  PhoneAuthProvider,
  linkWithCredential,
  EmailAuthProvider,
  signInWithCredential,
  signInWithPopup,
  GoogleAuthProvider,
  OAuthProvider,
} from 'firebase/auth';
import { doc, setDoc, getDoc, onSnapshot, deleteDoc } from 'firebase/firestore';
import { fetchSignInMethodsForEmail } from 'firebase/auth';
import { db } from '@/firebase';
import { displayNameForUser } from '@/lib/userDisplayName';
import { friendlyError } from '@/utils/friendlyError';
import { firestoreGet, firestoreWrite, firestoreWriteBackground } from '@/lib/firestoreSafe';

interface AuthContextType {
  user: FirebaseUser | null;
  loading: boolean;
  isEmailVerified: boolean;
  isProfileVerified: boolean;
  profileVerificationStatus: string | null;
  /** Saved full name from userProfiles/{uid} — set in Profile → Profile Details. Shows app-wide in chat/responses; falls back to #userXXXX. */
  savedFullName: string;
  /** Saved username from userProfiles/{uid} — the user's chosen display name; takes priority over fullName app-wide. */
  savedUsername: string;
  savedPhone?: string;
  showWelcomePopup: boolean;
  signUp: (identifier: string, password: string, userData?: { full_name?: string; first_name?: string; last_name?: string }) => Promise<{ error: any | null; requiresVerification?: boolean; emailSent?: boolean }>;
  signIn: (identifier: string, password: string) => Promise<{ error: any | null; requiresVerification?: boolean; emailSent?: boolean }>;
  signOut: () => Promise<void>;
  resendConfirmation: () => Promise<{ error: any | null }>;
  sendPasswordResetEmail: (email: string) => Promise<{ error: any | null }>;
  confirmPasswordReset: (oobCode: string, newPassword: string) => Promise<{ error: any | null }>;
  verifyPhoneOTP: (otp: string, verificationId: string) => Promise<{ error: any | null }>;
  sendPhoneOTP: (phoneNumber: string) => Promise<{ error: any | null; verificationId?: string }>;
  signInWithGoogle: () => Promise<{ error: any | null }>;
  signInWithApple: () => Promise<{ error: any | null }>;
  deleteAccount: (password?: string) => Promise<{ error: any | null }>;
  verifyPassword: (password: string) => Promise<{ error: any | null; isValid: boolean }>;
  verifyGoogleForDelete: () => Promise<{ error: any | null; isValid: boolean }>;
  sendDeletePhoneOTP: () => Promise<{ error: any | null; verificationId?: string }>;
  verifyDeletePhoneOTP: (otp: string) => Promise<{ error: any | null; isValid: boolean }>;
  resetDeletePhoneReauth: () => void;
  closeWelcomePopup: () => void;
  clearAuthState: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isEmailVerified, setIsEmailVerified] = useState<boolean>(false);
  const [isProfileVerified, setIsProfileVerified] = useState<boolean>(false);
  const [profileVerificationStatus, setProfileVerificationStatus] = useState<string | null>(null);
  const [savedFullName, setSavedFullName] = useState<string>('');
  const [savedUsername, setSavedUsername] = useState<string>('');
  const [savedPhone, setSavedPhone] = useState<string>('');
  const [showWelcomePopup, setShowWelcomePopup] = useState<boolean>(false);

  // Load profile verification status when user changes - REALTIME
  const loadProfileData = (currentUser: FirebaseUser | null) => {
    if (currentUser) {
      // Setting up real-time profile listener
      const profileRef = doc(db, 'userProfiles', currentUser.uid);
      const privateProfileRef = doc(db, 'userProfiles', currentUser.uid, 'private', 'profile');
      let privateProfileExists = false;

      const applyPhone = (data: any) => {
        // Forms expect an E.164 string ("+919747460245") for splitE164Phone.
        const rawPhone = String(data?.phone || '').trim();
        if (!rawPhone) {
          setSavedPhone('');
        } else if (rawPhone.startsWith('+')) {
          setSavedPhone(rawPhone);
        } else {
          const digits = rawPhone.replace(/\D/g, '');
          setSavedPhone(digits ? `${data?.countryCode || '+91'}${digits}` : '');
        }
      };

      // Set up real-time listener for private profile changes (phone/country code)
      const unsubscribePrivate = onSnapshot(privateProfileRef, (privateDoc) => {
        if (privateDoc.exists()) {
          privateProfileExists = true;
          applyPhone(privateDoc.data());
        } else {
          privateProfileExists = false;
        }
      }, () => {
        // Private profile read is optional; legacy fallback below still works.
      });
      
      // Set up real-time listener for profile changes
      const unsubscribePublic = onSnapshot(profileRef, (profileDoc) => {
        if (profileDoc.exists()) {
          const profileData = profileDoc.data();
          // Profile data updated
          setIsProfileVerified(profileData.isProfileVerified || false);
          setProfileVerificationStatus(profileData.verificationStatus || null);
          setSavedFullName(profileData.fullName || '');
          setSavedUsername(profileData.username || '');
          // Legacy fallback: older documents stored phone/countryCode publicly.
          if (!privateProfileExists) {
            applyPhone(profileData);
          }
        } else {
          // No profile found, setting defaults
          setIsProfileVerified(false);
          setProfileVerificationStatus(null);
          setSavedFullName('');
          setSavedUsername('');
          if (!privateProfileExists) setSavedPhone('');
        }
      }, (error) => {
        console.log('Error in profile listener:', error);
        setIsProfileVerified(false);
        setProfileVerificationStatus(null);
        setSavedFullName('');
        setSavedUsername('');
      });
      
      // Return unsubscribe function for cleanup
      return () => {
        unsubscribePrivate();
        unsubscribePublic();
      };
    } else {
      setIsProfileVerified(false);
      setProfileVerificationStatus(null);
      setSavedFullName('');
      setSavedUsername('');
      setSavedPhone('');
      return null;
    }
  };

  useEffect(() => {
    let profileUnsubscribe: (() => void) | null = null;

    // Track whether the very first auth event has arrived. Firebase's persisted
    // session can take a moment to restore on app open; before that, events
    // are NOT real sign-outs.
    let firstAuthEventArrived = false;

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      // Ignore transient "no user" events before the persisted session has
      // been restored — these are NOT sign-outs, just the restore in flight.
      if (!firstAuthEventArrived && !currentUser && auth.currentUser === null) {
        // Give the session restore one microtask cycle; if Firebase still has
        // nothing stored, this really is a signed-out visitor.
        Promise.resolve().then(() => {
          if (auth.currentUser) return; // session restored — ignore this event
          setUser(null);
          setIsEmailVerified(false);
          setLoading(false);
        });
        firstAuthEventArrived = true;
        return;
      }
      firstAuthEventArrived = true;

      setUser(currentUser);
      setIsEmailVerified(currentUser?.emailVerified || false);
      
      // Clean up previous profile listener
      if (profileUnsubscribe) {
        profileUnsubscribe();
      }
      
      // Set up new real-time profile listener (non-blocking)
      if (currentUser) {
        profileUnsubscribe = loadProfileData(currentUser);
      }
      setLoading(false);
    });
    
    return () => {
      unsubscribe();
      if (profileUnsubscribe) {
        profileUnsubscribe();
      }
    };
  }, []);

  // Helper function to detect if input is email or phone
  const isEmail = (identifier: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier);
  };

  // Timeout wrapper so a stalled Firestore read can never block sign-in/up
  // indefinitely (the button would stay disabled forever with no error).
  const withTimeout = async <T,>(promise: Promise<T>, ms: number, label: string): Promise<T> => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      return await Promise.race([
        promise,
        new Promise<T>((_, reject) => {
          timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  const signUp = async (identifier: string, password: string, userData?: { full_name?: string; first_name?: string; last_name?: string }) => {
    try {
      setLoading(true);
      
      if (isEmail(identifier)) {
        // Check if email is blocked (restricted or frozen)
        try {
          const emailLower = identifier.toLowerCase();
          const blockedEmailDoc = await withTimeout(getDoc(doc(db, 'blockedEmails', emailLower)), 5000, 'Blocked-email check');
          
          if (blockedEmailDoc.exists()) {
            const blockData = blockedEmailDoc.data();
            const expiresAt = blockData.expiresAt?.toDate ? blockData.expiresAt.toDate() : (blockData.expiresAt ? new Date(blockData.expiresAt) : null);
            
            // Check if block is still active
            if (expiresAt && expiresAt > new Date()) {
              const blockType = blockData.blockType || 'blocked';
              const daysRemaining = Math.ceil((expiresAt.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
              
              toast({
                title: 'Email Blocked',
                description: `This email has been ${blockType === 'restricted' ? 'restricted' : 'frozen'}. ${blockType === 'restricted' ? `You cannot sign up with this email for ${daysRemaining} day(s).` : `You cannot sign up with this email for ${daysRemaining} day(s).`}`,
                variant: 'destructive',
              });
              setLoading(false);
              return { error: new Error('Email is blocked') };
            } else if (expiresAt) {
              // Block has expired, remove it (background — must not gate signup)
              firestoreWriteBackground(deleteDoc(doc(db, 'blockedEmails', emailLower)), 'Expired block cleanup (email)');
            }
          }
        } catch (blockCheckError) {
          console.error('Error checking blocked emails:', blockCheckError);
          // Continue with sign-up if check fails
        }
        
        // Email signup
        const result = await createUserWithEmailAndPassword(auth, identifier, password);
        
        // Check if user is blocked by userId (after successful sign-up)
        try {
          const userBlockedDoc = await withTimeout(getDoc(doc(db, 'blockedUsers', result.user.uid)), 5000, 'Blocked-user check');
          if (userBlockedDoc.exists()) {
            const blockData = userBlockedDoc.data();
            const expiresAt = blockData.expiresAt?.toDate ? blockData.expiresAt.toDate() : (blockData.expiresAt ? new Date(blockData.expiresAt) : null);
            
            if (expiresAt && expiresAt > new Date()) {
              // Delete the user account immediately
              await firebaseDeleteUser(result.user);
              const blockType = blockData.blockType || 'blocked';
              const daysRemaining = Math.ceil((expiresAt.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
              
              toast({
                title: 'Email Blocked',
                description: `This email has been ${blockType === 'restricted' ? 'restricted' : 'frozen'}. You cannot sign up with this email for ${daysRemaining} day(s).`,
                variant: 'destructive',
              });
              setLoading(false);
              return { error: new Error('Email is blocked') };
            } else if (expiresAt) {
              // Block has expired, remove it (background — must not gate signup)
              firestoreWriteBackground(deleteDoc(doc(db, 'blockedUsers', result.user.uid)), 'Expired block cleanup (user)');
              firestoreWriteBackground(deleteDoc(doc(db, 'blockedEmails', identifier.toLowerCase())), 'Expired block cleanup (email)');
            }
          }
        } catch (blockCheckError) {
          console.error('Error checking blocked users:', blockCheckError);
          // Continue with sign-up if check fails
        }

        if (userData?.full_name) {
          await updateProfile(result.user, { displayName: userData.full_name });
        }

        // Store additional user profile data in userProfiles collection
        // (background write — signup success must never wait on Firestore)
        if (userData?.full_name || userData?.first_name || userData?.last_name) {
          try {
            firestoreWriteBackground(setDoc(doc(db, 'userProfiles', result.user.uid), {
              userId: result.user.uid,
              fullName: userData?.full_name || '',
              firstName: userData?.first_name || '',
              lastName: userData?.last_name || '',
              isProfileVerified: false,
              verificationMethod: 'manual',
              createdAt: new Date(),
              updatedAt: new Date()
            }), 'Signup profile write');
            console.log('User profile data stored (background)');
          } catch (profileError) {
            console.error('Error storing user profile:', profileError);
            // Don't fail the signup if profile storage fails
          }
        }

        // Store the account email in the private contact subdocument only.
        try {
          firestoreWriteBackground(setDoc(doc(db, 'users', result.user.uid, 'private', 'contact'), {
            email: identifier,
            updatedAt: new Date()
          }, { merge: true }), 'Signup private contact write');
        } catch (contactError) {
          console.warn('Signup private contact write failed:', contactError);
        }

        // Send email verification
        let emailSent = false;
        try {
          console.log('📧 Sending email verification to:', identifier);
          console.log('🔗 Callback URL:', `${window.location.origin}/auth/callback`);
          
          // Try custom email via Cloud Function first (with enqir.in branding)
          try {
            const customEmailUrl = `${functionsBaseUrl}/sendCustomSignInLink`;
            
            console.log('📧 Attempting to send custom email via Cloud Function...');
            const response = await fetch(customEmailUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                email: identifier,
                continueUrl: `${window.location.origin}/auth/callback`,
              }),
            });

            if (response.ok) {
              try {
                const emailResult = await response.json();
                if (emailResult.success) {
                  emailSent = true;
                  console.log('✅ Custom email sent successfully via:', emailResult.sentVia || 'sendgrid');
                } else {
                  console.log('⚠️ Custom email returned failure:', emailResult.error || emailResult.note);
                }
              } catch (parseError) {
                console.log('⚠️ Failed to parse custom email response');
              }
            } else {
              try {
                const errorResult = await response.json();
                console.log('⚠️ Custom email failed:', errorResult.error || errorResult.note || `HTTP ${response.status}`);
              } catch (parseError) {
                console.log('⚠️ Custom email failed with HTTP:', response.status);
              }
            }
          } catch (customEmailError: any) {
            console.log('⚠️ Custom email error:', customEmailError.message);
          }

          // Fallback to Firebase email verification if custom email didn't work
          if (!emailSent) {
            console.log('📧 Using Firebase sendEmailVerification (fallback)');
            await sendEmailVerification(result.user, {
              url: `${window.location.origin}/auth/callback`,
              handleCodeInApp: true,
            });
            emailSent = true;
            console.log('✅ Firebase email verification sent to:', identifier);
          }
        } catch (emailError: any) {
          console.error('❌ Email sending error:', emailError.code, emailError.message);
          emailSent = false;
        }

        setLoading(false);
        return { error: null, requiresVerification: true, emailSent };
      } else {
        // Phone signup - temporarily disabled
        toast({
          title: 'Phone authentication disabled',
          description: 'Please use email authentication. Phone auth requires billing setup.',
          variant: 'destructive',
        });
        setLoading(false);
        return { error: new Error('Phone authentication disabled') };
      }
    } catch (error: any) {
      let errorTitle = 'Sign up failed';
      let errorDescription = error.message;
      
      // Handle weak password error with cleaner message
      if (error.code === 'auth/weak-password') {
        errorTitle = 'Password should be at least 6 characters';
        errorDescription = '';
      } else if (error.code === 'auth/email-already-in-use') {
        errorTitle = 'This email is already in use.';
        errorDescription = '';
      }
      
      toast({
        title: errorTitle,
        description: errorDescription,
        variant: 'destructive',
      });
      setLoading(false);
      return { error };
    }
  };

  const signIn = async (identifier: string, password: string) => {
    try {
      console.log('🔐 Starting sign-in process for:', identifier);
      setLoading(true);
      
      if (isEmail(identifier)) {
        console.log('🔐 Attempting email sign-in');
        
        // Run the blocked-email check IN PARALLEL with auth to save a round-trip.
        // If blocked, we sign the user out right after auth completes below.
        const emailLower = identifier.toLowerCase();
        const blockedEmailPromise = withTimeout(getDoc(doc(db, 'blockedEmails', emailLower)), 5000, 'Blocked-email check')
          .catch((blockCheckError) => {
            console.error('Error checking blocked emails:', blockCheckError);
            return null; // Continue with sign-in if check fails
          });
        
        const result = await signInWithEmailAndPassword(auth, identifier, password);
        const blockedEmailDoc = await blockedEmailPromise;
        console.log('🔐 Sign-in result:', { uid: result.user.uid, emailVerified: result.user.emailVerified });
        try {
          firestoreWriteBackground(setDoc(doc(db, 'users', result.user.uid, 'private', 'contact'), {
            email: identifier,
            updatedAt: new Date()
          }, { merge: true }), 'Signin private contact write');
        } catch (contactError) {
          console.warn('Signin private contact write failed:', contactError);
        }
        
        // Handle the parallel blocked-email check result
        if (blockedEmailDoc?.exists()) {
          const blockData = blockedEmailDoc.data();
          const expiresAt = blockData.expiresAt?.toDate ? blockData.expiresAt.toDate() : (blockData.expiresAt ? new Date(blockData.expiresAt) : null);
          
          // Check if block is still active
          if (expiresAt && expiresAt > new Date()) {
            await firebaseSignOut(auth);
            const blockType = blockData.blockType || 'blocked';
            const daysRemaining = Math.ceil((expiresAt.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
            
            toast({
              title: 'Account Blocked',
              description: `This account has been ${blockType === 'restricted' ? 'restricted' : 'frozen'}. Access will be restored in ${daysRemaining} day(s).`,
              variant: 'destructive',
            });
            setLoading(false);
            return { error: new Error('Account is blocked') };
          } else if (expiresAt) {
            // Block has expired, remove it (background — must not gate sign-in)
            firestoreWriteBackground(deleteDoc(doc(db, 'blockedEmails', emailLower)), 'Expired block cleanup (sign-in)');
          }
        }
        
        // Check if user is blocked by userId (after successful sign-in)
        try {
          const userBlockedDoc = await withTimeout(getDoc(doc(db, 'blockedUsers', result.user.uid)), 5000, 'Blocked-user check');
          if (userBlockedDoc.exists()) {
            const blockData = userBlockedDoc.data();
            const expiresAt = blockData.expiresAt?.toDate ? blockData.expiresAt.toDate() : (blockData.expiresAt ? new Date(blockData.expiresAt) : null);
            
            if (expiresAt && expiresAt > new Date()) {
              // Sign out the user immediately
              await firebaseSignOut(auth);
              const blockType = blockData.blockType || 'blocked';
              const daysRemaining = Math.ceil((expiresAt.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
              
              toast({
                title: 'Account Blocked',
                description: `This account has been ${blockType === 'restricted' ? 'restricted' : 'frozen'}. ${blockType === 'restricted' ? `Access will be restored in ${daysRemaining} day(s).` : `Access will be restored in ${daysRemaining} day(s).`}`,
                variant: 'destructive',
              });
              setLoading(false);
              return { error: new Error('Account is blocked') };
            } else if (expiresAt) {
              // Block has expired, remove it (background — must not gate sign-in)
              firestoreWriteBackground(deleteDoc(doc(db, 'blockedUsers', result.user.uid)), 'Expired block cleanup (user)');
              if (result.user.email) {
                firestoreWriteBackground(deleteDoc(doc(db, 'blockedEmails', result.user.email.toLowerCase())), 'Expired block cleanup (email)');
              }
            }
          }
        } catch (blockCheckError) {
          console.error('Error checking blocked users:', blockCheckError);
          // Continue with sign-in if check fails
        }
        
        // Skip email verification check for testing
        console.log('🔐 Sign-in successful, showing welcome popup');
        setShowWelcomePopup(true);
        setLoading(false);
        return { error: null };
      } else {
        // Phone signin - temporarily disabled
        toast({
          title: 'Phone authentication disabled',
          description: 'Please use email authentication. Phone auth requires billing setup.',
          variant: 'destructive',
        });
        setLoading(false);
        return { error: new Error('Phone authentication disabled') };
      }
    } catch (error: any) {
      console.error("🔍 Firebase signIn error details:", {
        code: error.code,
        message: error.message,
        stack: error.stack,
        name: error.name
      });
      
      // Always clear loading state on error
      setLoading(false);
      
      // Better error messages based on error codes
      let errorTitle = 'Sign in failed';
      let errorDescription = error.message;

      if (error.code === 'auth/invalid-credential') {
        errorTitle = 'Hmm, That Doesn\'t Look Right 🔐';
        errorDescription = 'The email or password seems off. Double-check and give it another shot!';
      } else if (error.code === 'auth/user-not-found') {
        errorTitle = 'Whoops! Account Not Found 👤';
        errorDescription = 'We couldn\'t find an account with this email. New here? Sign up to get started!';
      } else if (error.code === 'auth/wrong-password') {
        errorTitle = 'Wrong Password Alert! 🚨';
        errorDescription = 'That password doesn\'t match. Forgot it? No worries - you can reset it anytime!';
      } else if (error.code === 'auth/too-many-requests') {
        errorTitle = 'Slow Down There, Speed Racer! ⏸️';
        errorDescription = 'Too many attempts! Take a breather and try again in a few minutes.';
      } else if (error.code === 'auth/network-request-failed') {
        const isLocalhost = typeof window !== 'undefined' && window.location.hostname === 'localhost';
        errorTitle = 'Connection Troubles 🌐';
        if (isLocalhost) {
          errorDescription = 'Unable to connect to Firebase from localhost. This is a network/firewall issue. Try: 1) Disable ad blockers, 2) Check firewall settings, 3) Try a different browser, 4) Use the live site (enqir.in) instead.';
        } else {
          errorDescription = 'Unable to connect to Firebase. Please check your internet connection, disable ad blockers, and try again. If the problem persists, Firebase services may be temporarily unavailable.';
        }
      } else if (error.code === 'auth/user-disabled') {
        errorTitle = 'Account Temporarily Unavailable 🚫';
        errorDescription = 'This account is currently disabled. Please reach out to support for help.';
      } else if (error.code === 'auth/operation-not-allowed') {
        errorTitle = 'Sign-in Method Unavailable ⚙️';
        errorDescription = 'Email/password sign-in isn\'t enabled right now. Contact support for assistance.';
      } else if (error.code === 'auth/user-already-exists') {
        errorTitle = 'Already Have an Account? 🎯';
        errorDescription = 'An account with this email already exists! Try signing in instead.';
      } else if (error.code === 'auth/invalid-api-key') {
        errorTitle = 'Configuration Issue ⚠️';
        errorDescription = 'There\'s a setup problem on our end. Please contact support.';
      } else if (error.code === 'auth/project-not-found') {
        errorTitle = 'Project Configuration Error 🔧';
        errorDescription = 'We\'re having a technical hiccup. Please contact support for help.';
      }
      
      toast({
        title: errorTitle,
        description: errorDescription,
        variant: 'destructive',
      });
      // Loading state already cleared above, ensure it's cleared
      setLoading(false);
      return { error };
    }
  };

  const signOut = async () => {
    try {
      console.log('🔐 Starting sign-out process');
      
      // Clear all local state first
      setUser(null);
      setIsEmailVerified(false);
      setIsProfileVerified(false);
      setProfileVerificationStatus(null);
      setShowWelcomePopup(false);
      
      // Clear email link sign-in flag
      window.localStorage.removeItem('signedInViaEmailLink');
      
      // Sign out from Firebase
      await firebaseSignOut(auth);
      
      console.log('🔐 Sign-out successful');
      toast({ title: 'Signed out', description: 'You have been signed out successfully.' });
      
      // Small delay before redirect to ensure state is cleared
      setTimeout(() => {
        window.location.href = '/';
      }, 100);
      
    } catch (error: any) {
      console.error('🔐 Sign-out error:', error);
      toast({
        title: 'Sign out failed',
        description: friendlyError(error),
        variant: 'destructive',
      });
    }
  };

  const closeWelcomePopup = () => {
    setShowWelcomePopup(false);
  };

  const clearAuthState = () => {
    console.log('🔐 Clearing all authentication state');
    setUser(null);
    setIsEmailVerified(false);
    setIsProfileVerified(false);
    setProfileVerificationStatus(null);
    setSavedUsername('');
    setSavedPhone('');
    setShowWelcomePopup(false);
    setLoading(false);
  };

  const verifyPassword = async (password: string) => {
    try {
      if (!auth.currentUser || !auth.currentUser.email) {
        return { error: 'No user is currently signed in.', isValid: false };
      }

      const currentUser = auth.currentUser;
      const credential = EmailAuthProvider.credential(currentUser.email, password);
      
      // Attempt to re-authenticate (this verifies the password)
      await reauthenticateWithCredential(currentUser, credential);
      
      return { error: null, isValid: true };
    } catch (error: any) {
      if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        return { error: 'Incorrect password', isValid: false };
      } else if (error.code === 'auth/too-many-requests') {
        return { error: 'Too many failed attempts. Please try again later.', isValid: false };
      }
      return { error: error.message || 'Password verification failed', isValid: false };
    }
  };

  const verifyGoogleForDelete = async () => {
    try {
      if (!auth.currentUser) {
        return { error: 'No user is currently signed in.', isValid: false };
      }
      await reauthenticateWithPopup(auth.currentUser, new GoogleAuthProvider());
      return { error: null, isValid: true };
    } catch (error: any) {
      const code = error?.code || '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return { error: 'Google verification was cancelled. Please try again.', isValid: false };
      }
      if (code === 'auth/too-many-requests') {
        return { error: 'Too many failed attempts. Please try again later.', isValid: false };
      }
      return { error: friendlyError(error, 'Google verification failed. Please try again.'), isValid: false };
    }
  };

  let deletePhoneVerifier: RecaptchaVerifier | null = null;
  let deletePhoneConfirmation: Awaited<ReturnType<typeof reauthenticateWithPhoneNumber>> | null = null;

  const resetDeletePhoneReauth = () => {
    deletePhoneConfirmation = null;
    try {
      deletePhoneVerifier?.clear();
    } catch {
      // Verifier already cleared.
    }
    deletePhoneVerifier = null;
  };

  const sendDeletePhoneOTP = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser || !currentUser.phoneNumber) {
      return { error: 'No phone number is linked to this account.' };
    }
    resetDeletePhoneReauth();
    try {
      deletePhoneVerifier = new RecaptchaVerifier(auth, 'delete-account-recaptcha', {
        size: 'invisible',
      });
      deletePhoneConfirmation = await reauthenticateWithPhoneNumber(
        currentUser,
        currentUser.phoneNumber,
        deletePhoneVerifier,
      );
      try {
        deletePhoneVerifier?.clear();
      } catch {
        // Verifier already consumed.
      }
      deletePhoneVerifier = null;
      return { error: null, verificationId: deletePhoneConfirmation.verificationId };
    } catch (error: any) {
      resetDeletePhoneReauth();
      const code = error?.code || '';
      if (code === 'auth/too-many-requests' || code === 'auth/sms-quota-exceeded') {
        return { error: 'Too many attempts. Please wait a few minutes and try again.' };
      }
      return { error: friendlyError(error, 'Failed to send the verification code. Please try again.') };
    }
  };

  const verifyDeletePhoneOTP = async (otp: string) => {
    if (!deletePhoneConfirmation) {
      return { error: 'No verification is in progress. Please send a new code.', isValid: false };
    }
    try {
      await deletePhoneConfirmation.confirm(otp.trim());
      deletePhoneConfirmation = null;
      return { error: null, isValid: true };
    } catch (error: any) {
      const code = error?.code || '';
      if (code === 'auth/invalid-verification-code' || code === 'auth/code-expired') {
        return { error: 'That code is incorrect or expired. Please try again.', isValid: false };
      }
      if (code === 'auth/too-many-requests') {
        return { error: 'Too many failed attempts. Please try again later.', isValid: false };
      }
      return { error: friendlyError(error, 'Phone verification failed. Please try again.'), isValid: false };
    }
  };

  const deleteAccount = async (password?: string) => {
    try {
      if (!auth.currentUser) {
        throw new Error('No user is currently signed in.');
      }

      const currentUser = auth.currentUser;

      // Direct password callers still re-auth here. The dialog verifies
      // password, Google or phone first, so it calls this without a password.
      if (password) {
        if (!currentUser.email) {
          throw new Error('User email is required for password verification.');
        }
        try {
          const credential = EmailAuthProvider.credential(currentUser.email, password);
          await reauthenticateWithCredential(currentUser, credential);
        } catch (reauthError: any) {
          if (reauthError.code === 'auth/wrong-password') {
            throw new Error('Incorrect password. Please try again.');
          } else if (reauthError.code === 'auth/invalid-credential') {
            throw new Error('Invalid credentials. Please check your password.');
          } else if (reauthError.code === 'auth/too-many-requests') {
            throw new Error('Too many failed attempts. Please try again later.');
          }
          throw reauthError;
        }
      }

      // Delete all user data and the Auth account on the trusted backend.
      // The backend removes enquiries, listings, responses, chats, notifications,
      // private subdocuments, identity assets and the Firebase Auth user.
      // Payment records are retained pending an owner retention decision.
      const { deleteAccountOnServer } = await import('@/services/privateData');
      const result = await deleteAccountOnServer();
      if (!result?.success) {
        throw new Error('Account deletion did not complete. Please try again.');
      }

      // Explicitly clear all local auth state to ensure immediate logout
      clearAuthState();
      
      // Clear ONLY this account's email-link state. Unrelated settings, drafts,
      // caches and view preferences must survive account deletion.
      try {
        window.localStorage.removeItem('signedInViaEmailLink');
        window.localStorage.removeItem('emailForSignIn');
        window.localStorage.removeItem('pendingEmailLink');
      } catch (e) {
        // Ignore if already cleared
      }

      toast({
        title: 'Account Deleted',
        description: 'Your account and all associated data have been permanently deleted. You have been logged out.',
      });

      // Small delay before redirect to ensure all state is cleared
      setTimeout(() => {
      window.location.href = '/';
      }, 100);

      return { error: null };
    } catch (error: any) {
      console.error('Error deleting account:', error);
      
      let errorMessage = 'Failed to delete account. Please try again.';
      
      // Handle specific error codes
      if (error.code === 'auth/requires-recent-login') {
        errorMessage = 'For security reasons, please sign in again before deleting your account.';
      } else if (error.code === 'auth/wrong-password') {
        errorMessage = 'Incorrect password. Please check your password and try again.';
      } else if (error.code === 'auth/invalid-credential') {
        errorMessage = 'Invalid credentials. Please check your password and try again.';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many failed attempts. Please try again later.';
      } else if (error.code === 'auth/user-mismatch') {
        errorMessage = 'User mismatch. Please sign in again and try deleting your account.';
      } else if (error.code === 'auth/user-not-found') {
        errorMessage = 'User not found. The account may have already been deleted.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast({
        title: 'Account Deletion Failed',
        description: errorMessage,
        variant: 'destructive',
      });

      return { error };
    }
  };

  const resendConfirmation = async () => {
    try {
      if (!auth.currentUser) {
        throw new Error('You must be signed in to resend verification email.');
      }
      console.log('📧 Resending verification email to:', auth.currentUser.email);
      await sendEmailVerification(auth.currentUser, {
        url: `${window.location.origin}/auth/callback`,
        handleCodeInApp: true,
      });
      console.log('✅ Verification email resent successfully');
      toast({ 
        title: 'Email sent', 
        description: 'Verification email resent. Please check your inbox (and spam folder).' 
      });
      return { error: null };
    } catch (error: any) {
      console.error('❌ Resend verification email error:', error);
      let errorMessage = error.message || 'Failed to resend email';
      
      if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many requests. Please wait a few minutes before trying again.';
      }
      
      toast({
        title: 'Failed to resend email',
        description: errorMessage,
        variant: 'destructive',
      });
      return { error };
    }
  };

  const sendPasswordResetEmail = async (email: string) => {
    try {
      console.log('📧 Attempting to send password reset email to:', email);
      await firebaseSendPasswordResetEmail(auth, email, {
        url: `${window.location.origin}/reset-password`,
        handleCodeInApp: true,
      });
      console.log('✅ Password reset email sent successfully');
      toast({ 
        title: 'Password reset email sent', 
        description: 'Please check your inbox (and spam folder) for a password reset link.' 
      });
      return { error: null };
    } catch (error: any) {
      console.error('❌ Password reset email error:', error);
      let errorMessage = error.message || 'Failed to send password reset email';
      
      // Provide more helpful error messages
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'No account found with this email address.';
      } else if (error.code === 'auth/invalid-email') {
        errorMessage = 'Invalid email address. Please check and try again.';
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = 'Too many requests. Please try again later.';
      }
      
      toast({
        title: 'Failed to send password reset email',
        description: errorMessage,
        variant: 'destructive',
      });
      return { error };
    }
  };

  const confirmPasswordReset = async (oobCode: string, newPassword: string) => {
    try {
      await firebaseConfirmPasswordReset(auth, oobCode, newPassword);
      toast({ title: 'Password reset successful', description: 'Your password has been reset. You can now sign in with your new password.' });
      return { error: null };
    } catch (error: any) {
      toast({
        title: 'Password reset failed',
        description: friendlyError(error),
        variant: 'destructive',
      });
      return { error };
    }
  };

  const sendPhoneOTP = async (phoneNumber: string) => {
    // Firebase's invisible reCAPTCHA is SINGLE-USE: every signInWithPhoneNumber
    // call needs a FRESH verifier. Reusing a cached one (the old behaviour)
    // fails with captcha-check-failed after the first attempt and blocks all
    // further OTP sends until a full page refresh.
    const resetRecaptcha = () => {
      try {
        (window.recaptchaVerifier as any)?.clear?.();
      } catch { /* already cleared */ }
      window.recaptchaVerifier = undefined;
      // Widgets rendered outside the page's React tree (e.g. the Profile page
      // mounts/unmounts its #recaptcha-container anchor) can leave a stale
      // widget bound to a removed element — clear Firebase's cache too.
      try {
        (window as any).grecaptcha?.reset?.();
      } catch { /* grecaptcha not loaded yet */ }
    };
    resetRecaptcha();
    try {
      const formattedPhone = phoneNumber.startsWith('+') ? phoneNumber : `+${phoneNumber}`;
      const verifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        'size': 'invisible',
      });
      window.recaptchaVerifier = verifier;

      const confirmationResult = await signInWithPhoneNumber(auth, formattedPhone, verifier);
      window.verificationId = confirmationResult.verificationId;
      // Consumed — a fresh verifier will be created on the next send.
      resetRecaptcha();
      
      toast({
        title: 'OTP sent',
        description: 'Please enter the OTP sent to your phone number.',
      });
      
      return { error: null, verificationId: confirmationResult.verificationId };
    } catch (error: any) {
      // Clear the broken/consumed verifier so the next attempt gets a fresh one.
      resetRecaptcha();
      const code = error?.code || '';
      const isThrottled = code === 'auth/too-many-requests' || code === 'auth/sms-quota-exceeded';
      toast({
        title: isThrottled ? 'Too many attempts' : 'Failed to send OTP',
        description: isThrottled
          ? 'We\'ve sent too many codes to this number recently. Please wait a few minutes and try again.'
          : friendlyError(error),
        variant: 'destructive',
      });
      return { error };
    }
  };

  const verifyPhoneOTP = async (otp: string, verificationId: string) => {
    try {
      const credential = PhoneAuthProvider.credential(verificationId, otp);
      
      // Store user data in Firestore (doc ID must be the UID to match security rules;
      // phone-number IDs were always denied and made OTP sign-in report failure
      // even though sign-in succeeded). Fire-and-forget: sign-in must NEVER be
      // blocked by a slow Firestore write (the button would spin forever).
      const persistUser = (uid: string, phoneNumber: string | null, displayName: string | null) => {
        // Contact details stay in the private subdocument; the public user doc
        // only carries non-sensitive display fields.
        withTimeout(setDoc(doc(db, 'users', uid), {
          uid,
          displayName,
          createdAt: new Date(),
        }, { merge: true }), 8000, 'User doc write').catch((writeError) => {
          console.warn('Phone sign-in: user doc write delayed/failed (sign-in still valid):', writeError);
        });
        withTimeout(setDoc(doc(db, 'users', uid, 'private', 'contact'), {
          phoneNumber,
          updatedAt: new Date(),
        }, { merge: true }), 8000, 'User private contact write').catch((writeError) => {
          console.warn('Phone sign-in: private contact write delayed/failed (sign-in still valid):', writeError);
        });
      };
      
      if (auth.currentUser) {
        // Link phone to existing account
        await withTimeout(linkWithCredential(auth.currentUser, credential), 15000, 'Phone link');
        persistUser(auth.currentUser.uid, auth.currentUser.phoneNumber, auth.currentUser.displayName);
      } else {
        // Sign in with phone
        const result = await withTimeout(signInWithCredential(auth, credential), 15000, 'Phone sign-in');
        persistUser(result.user.uid, result.user.phoneNumber, result.user.displayName);
      }
      
      toast({
        title: 'Phone verified',
        description: 'Your phone number has been verified successfully.',
      });
      
      return { error: null };
    } catch (error: any) {
      const code = error?.code || '';
      // Always log the raw code — friendly messages must never hide the cause.
      console.error('❌ Phone OTP verify failed:', code || error, error);
      const isThrottled = code === 'auth/too-many-requests';
      // session-expired = the phone verification session (not the code) aged
      // out — same user action: go back and request a fresh OTP.
      const isWrongCode = code === 'auth/invalid-verification-code' || code === 'auth/code-expired' || code === 'auth/session-expired';
      toast({
        title: isThrottled ? 'Too many attempts' : 'OTP verification failed',
        description: isThrottled
          ? 'Too many verification attempts. Please wait a few minutes, then request a new OTP.'
          : isWrongCode
            ? 'That code isn\'t right or has expired. Please check the SMS and try again.'
            // Custom fallback carries the raw code — if no friendly message
            // matches, the toast itself names the cause (no devtools needed).
            : friendlyError(error, `Something went wrong (code: ${code || 'none'}). Please try again.`),
        variant: 'destructive',
      });
      return { error };
    }
  };

  const signInWithGoogle = async () => {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const u = result.user;

      // Ensure a Firestore users doc exists (same shape as email flow).
      // Background write — Google sign-in success must never wait on Firestore.
      const userDocRef = doc(db, 'users', u.uid);
      const ensureUserDoc = async () => {
        try {
          const snap = await firestoreGet(getDoc(userDocRef), 'Google user doc read');
          if (!snap.exists()) {
            await firestoreWrite(setDoc(userDocRef, {
              uid: u.uid,
              // Never store an email prefix as a display name — nameless
              // Google users resolve to the neutral #userXXXX instead.
              displayName: u.displayName || '',
              photoURL: u.photoURL || null,
              full_name: u.displayName || '',
              first_name: (u.displayName || '').split(' ')[0] || '',
              createdAt: new Date(),
              provider: 'google.com',
            }), 'Google user doc write');
            await firestoreWrite(setDoc(doc(db, 'users', u.uid, 'private', 'contact'), {
              email: u.email || null,
              updatedAt: new Date(),
            }, { merge: true }), 'Google user private contact write');
          }
        } catch (docError) {
          console.warn('Google sign-in: user doc sync delayed/failed (sign-in still valid):', docError);
        }
      };
      // Don't await — navigate immediately, doc lands in background
      ensureUserDoc();

      toast({ title: 'Signed in with Google', description: `Welcome${u.displayName ? `, ${u.displayName.split(' ')[0]}` : ''}!` });
      return { error: null };
    } catch (error: any) {
      // Account exists with same email but a different sign-in method -> explain linking
      if (error?.code === 'auth/account-exists-with-different-credential') {
        try {
          const email = error?.customData?.email;
          if (email) {
            const methods = await fetchSignInMethodsForEmail(auth, email);
            const passwordProvider = methods.includes('password');
            toast({
              title: 'Email already registered',
              description: passwordProvider
                ? 'This email is registered with a password. Log in with email once and this Google account gets linked automatically.'
                : 'This email is already registered with another sign-in method.',
            });
          }
        } catch {
          // best-effort hint only
        }
      } else if (error?.code !== 'auth/popup-closed-by-user' && error?.code !== 'auth/cancelled-popup-request') {
        toast({
          title: 'Google sign-in failed',
          description: error?.message || 'Please try again.',
          variant: 'destructive',
        });
      }
      return { error };
    }
  };

  const signInWithApple = async () => {
    // Apple sign-in requires Apple Developer account setup in Firebase Console.
    toast({
      title: 'Apple sign-in coming soon',
      description: 'Apple ID sign-in is not configured yet. Please use Google, Mobile, or Email for now.',
    });
    return { error: { code: 'apple-not-configured' } };
  };

  return (
    <AuthContext.Provider value={{ 
      user, 
      loading, 
      isEmailVerified,
      isProfileVerified,
      profileVerificationStatus,
      savedFullName,
      savedUsername,
      savedPhone,
      showWelcomePopup,
      signUp, 
      signIn, 
      signOut, 
      resendConfirmation,
      sendPasswordResetEmail,
      confirmPasswordReset,
      sendPhoneOTP,
      verifyPhoneOTP,
      signInWithGoogle,
      signInWithApple,
      deleteAccount,
      verifyPassword,
      verifyGoogleForDelete,
      sendDeletePhoneOTP,
      verifyDeletePhoneOTP,
      resetDeletePhoneReauth,
      closeWelcomePopup,
      clearAuthState
    }}>
      {children}
      <WelcomePopup 
        isVisible={showWelcomePopup}
        userName={displayNameForUser(user, savedFullName, savedUsername)}
        onClose={closeWelcomePopup}
      />
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

// Add global types for window object
declare global {
  interface Window {
    recaptchaVerifier?: RecaptchaVerifier;
    verificationId?: string;
  }
}