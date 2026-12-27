import React, { useState, useEffect, useContext, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { flushSync } from "react-dom";
import Layout from "@/components/Layout";
import { shortUserId } from "@/lib/userDisplayName";
import { firestoreWrite, withTimeout } from "@/lib/firestoreSafe";
// Trigger Vercel deployment
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Upload, Shield, User, Camera, CheckCircle, XCircle, Edit, Save, Trash2, Loader2, X, Tag, MapPin, ArrowLeft, LayoutDashboard, Image as ImageIcon } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { NotificationContext } from "@/contexts/NotificationContext";
import { db } from "@/firebase";
import { doc, setDoc, getDoc, serverTimestamp, collection, query, where, getDocs, orderBy, onSnapshot, updateDoc, deleteField, writeBatch, runTransaction } from "firebase/firestore";
import { toast } from "@/components/ui/use-toast";
import { uploadToCloudinaryPrivate, uploadToCloudinaryUnsigned } from "@/integrations/cloudinary";
import { realtimeAI } from "@/services/ai/realtimeAI";
import VerificationStatus from "@/components/VerificationStatus";
import { verifyIdNumberMatch, verifyIdNumberMatchBothSides } from '@/services/ai/idVerification';
import SecurityDashboard from "@/components/SecurityDashboard";
import { LoadingAnimation } from "@/components/LoadingAnimation";

const Profile = () => {
  const { user: authUser, sendPhoneOTP, verifyPhoneOTP } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const returnTo = searchParams.get('returnTo');
  const notificationContext = useContext(NotificationContext);
  const createNotification = notificationContext?.createNotification || (async () => {
    console.warn('NotificationContext not available');
  });
  
  // Profile states
  const [fullName /* shown in UI as username */ , setFullName] = useState("");
  const [username, setUsername] = useState("");
  // Profile picture (userProfiles.profilePicture → Cloudinary URL)
  const [photoUrl, setPhotoUrl] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [showPhotoActions, setShowPhotoActions] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [isProfileVerified, setIsProfileVerified] = useState(false);
  const [verificationStatus, setVerificationStatus] = useState<string | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  // Mobile OTP verification (username/phone section above the ID card)
  const [otpStage, setOtpStage] = useState(false);          // OTP boxes visible after clicking Verify
  const [otpListeners, setOtpListeners] = useState<string[]>(["", "", "", "", "", ""]);
  const [verificationId, setVerificationId] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [confirmingOtp, setConfirmingOtp] = useState(false);
  const [savingUsername, setSavingUsername] = useState(false);
  const [isEditingUsername, setIsEditingUsername] = useState(true);
  const [resendSeconds, setResendSeconds] = useState(60);
  const otpBoxRefs = useRef<(HTMLInputElement | null)[]>([]);

  // The mobile number is considered verified when it matches the number the
  // account is linked with (mobile-OTP sign-in or profile OTP verification).
  const linkedPhone = authUser?.phoneNumber || "";
  const e164Typed = `${countryCode}${phone.replace(/\D/g, "")}`;
  const isPhoneVerified = !!linkedPhone && linkedPhone === e164Typed;
  
  // ID upload states
  const [idType, setIdType] = useState("");
  const [idNumber, setIdNumber] = useState("");
  const [idFront, setIdFront] = useState<File | null>(null);
  const [idBack, setIdBack] = useState<File | null>(null);
  const [idFrontUrl, setIdFrontUrl] = useState("");
  const [idFrontPublicId, setIdFrontPublicId] = useState("");
  const [idBackUrl, setIdBackUrl] = useState("");
  const [verifyingId, setVerifyingId] = useState(false);
  const [idVerificationResult, setIdVerificationResult] = useState<{matches: boolean; error?: string; extractedNumber?: string} | null>(null);
  const [idErrors, setIdErrors] = useState<{[key: string]: string}>({});
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submittedProfileId, setSubmittedProfileId] = useState<string | null>(null);
  const [showRemoveConfirmDialog, setShowRemoveConfirmDialog] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [verificationCountdown, setVerificationCountdown] = useState(60);
  const inlineVerificationRef = useRef<HTMLDivElement>(null);

  // Camera state for ID upload
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [cameraVideoRef, setCameraVideoRef] = useState<HTMLVideoElement | null>(null);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile device
  useEffect(() => {
    const checkMobile = () => {
      const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera;
      const isMobileDevice = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent.toLowerCase()) ||
        (window.innerWidth <= 768);
      setIsMobile(isMobileDevice);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // SecurityDashboard data states
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [sellerSubmissions, setSellerSubmissions] = useState<any[]>([]);

  // Country codes for phone selection
  const countryCodes = [
    { code: "+91", country: "India", flag: "🇮🇳" },
    { code: "+1", country: "USA/Canada", flag: "🇺🇸" },
    { code: "+44", country: "UK", flag: "🇬🇧" },
    { code: "+61", country: "Australia", flag: "🇦🇺" },
    { code: "+971", country: "UAE", flag: "🇦🇪" },
    { code: "+966", country: "Saudi Arabia", flag: "🇸🇦" },
    { code: "+65", country: "Singapore", flag: "🇸🇬" },
    { code: "+60", country: "Malaysia", flag: "🇲🇾" },
    { code: "+66", country: "Thailand", flag: "🇹🇭" },
    { code: "+63", country: "Philippines", flag: "🇵🇭" },
    { code: "+62", country: "Indonesia", flag: "🇮🇩" },
    { code: "+84", country: "Vietnam", flag: "🇻🇳" },
    { code: "+86", country: "China", flag: "🇨🇳" },
    { code: "+81", country: "Japan", flag: "🇯🇵" },
    { code: "+82", country: "South Korea", flag: "🇰🇷" },
    { code: "+49", country: "Germany", flag: "🇩🇪" },
    { code: "+33", country: "France", flag: "🇫🇷" },
    { code: "+39", country: "Italy", flag: "🇮🇹" },
    { code: "+34", country: "Spain", flag: "🇪🇸" },
    { code: "+7", country: "Russia", flag: "🇷🇺" },
    { code: "+55", country: "Brazil", flag: "🇧🇷" },
    { code: "+52", country: "Mexico", flag: "🇲🇽" },
    { code: "+54", country: "Argentina", flag: "🇦🇷" },
    { code: "+27", country: "South Africa", flag: "🇿🇦" },
    { code: "+20", country: "Egypt", flag: "🇪🇬" },
    { code: "+234", country: "Nigeria", flag: "🇳🇬" },
    { code: "+254", country: "Kenya", flag: "🇰🇪" },
    { code: "+233", country: "Ghana", flag: "🇬🇭" },
    { code: "+212", country: "Morocco", flag: "🇲🇦" },
    { code: "+216", country: "Tunisia", flag: "🇹🇳" }
  ];

  // Countdown timer for verification
  useEffect(() => {
    if (!verifyingId) {
      // Reset countdown when not verifying
      setVerificationCountdown(60);
      return;
    }

    // Ensure countdown starts at 60 when verification begins
    setVerificationCountdown(60);

    // Start countdown timer immediately - update every second
    const interval = setInterval(() => {
      setVerificationCountdown((prev) => {
        if (prev <= 1) {
          return 60; // Reset to 60 seconds if verification is still running
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [verifyingId]);

  // Load profile data with REAL-TIME listener
  useEffect(() => {
    if (!authUser) return;
    
    console.log('🔄 Profile: Setting up real-time profile listener for:', authUser.uid);
    
    const profileRef = doc(db, 'userProfiles', authUser.uid);
    const privateProfileRef = doc(db, 'userProfiles', authUser.uid, 'private', 'profile');
    let privateProfileExists = false;
    const unsubscribe = onSnapshot(profileRef, (profileDoc) => {
      if (profileDoc.exists()) {
        const profileData = profileDoc.data();
        console.log('🔄 Profile: Profile data updated (REALTIME):', profileData);
        const loadedName = profileData.fullName || "";
        const loadedUsername = profileData.username || "";
        setFullName(loadedName);
        setUsername(loadedUsername);
        setPhotoUrl(profileData.profilePicture || "");
        setIsEditingUsername(!loadedUsername.trim());
        // Legacy fallback: older profile docs stored phone publicly.
        if (!privateProfileExists) {
          setPhone(profileData.phone || "");
          setCountryCode(profileData.countryCode || "+91");
        }
        setIsProfileVerified(profileData.isProfileVerified || false);
        setVerificationStatus(profileData.verificationStatus || null);
      } else {
        console.log('🔄 Profile: No profile found, setting defaults');
        setIsEditingUsername(true);
        setIsProfileVerified(false);
        setVerificationStatus(null);
        setPhotoUrl("");
      }
    }, (error) => {
      console.error('Error in profile listener:', error);
      setIsProfileVerified(false);
      setVerificationStatus(null);
    });
    const unsubscribePrivate = onSnapshot(privateProfileRef, (privateDoc) => {
      if (privateDoc.exists()) {
        privateProfileExists = true;
        const p = privateDoc.data();
        setPhone(p.phone || "");
        setCountryCode(p.countryCode || "+91");
        if (p.idType) setIdType(p.idType);
        if (p.idNumber) setIdNumber(p.idNumber);
        if (p.frontImageUrl) setIdFrontUrl(p.frontImageUrl);
        if (p.frontImagePublicId) setIdFrontPublicId(p.frontImagePublicId);
        if (p.backImageUrl) setIdBackUrl(p.backImageUrl);
      }
    }, () => {
      // Private profile read is optional; legacy public fields still load above.
    });
    
    return () => {
      console.log('🔄 Profile: Cleaning up profile listener');
      unsubscribe();
      unsubscribePrivate();
    };
  }, [authUser]);

  // Load SecurityDashboard data
  useEffect(() => {
    if (!authUser) return;
    
    const loadSecurityData = async () => {
      try {
        // Load user's enquiries
        const enquiriesQuery = query(
          collection(db, 'enquiries'),
          where('userId', '==', authUser.uid),
          orderBy('createdAt', 'desc')
        );
        const enquiriesSnapshot = await withTimeout(getDocs(enquiriesQuery), 12000, 'Profile enquiries read');
        const enquiriesData = enquiriesSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setEnquiries(enquiriesData);

        // Load user's seller submissions
        const submissionsQuery = query(
          collection(db, 'sellerSubmissions'),
          where('sellerId', '==', authUser.uid),
          orderBy('createdAt', 'desc')
        );
        const submissionsSnapshot = await withTimeout(getDocs(submissionsQuery), 12000, 'Profile submissions read');
        const submissionsData = submissionsSnapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data()
        }));
        setSellerSubmissions(submissionsData);
      } catch (error) {
        console.error('Error loading security data:', error);
      }
    };
    
    loadSecurityData();
  }, [authUser]);

  // ---------------- Username & Mobile number (section above the ID card) ----------------

  // Save just the username. A username belongs to one user only: once taken,
  // no other user can select it. The usernames/{key} doc is the unique claim
  // (key is the lower-cased name) and a transaction keeps check + write atomic.
  const handleUsernameSave = async () => {
    if (!authUser) return;
    const raw = username.trim();
    setSavingUsername(true);
    try {
      if (raw) {
        // Profiles made before this rule may not have a claim doc yet. Block a
        // name that another profile already holds (same spelling).
        const legacySnap = await getDocs(query(collection(db, 'userProfiles'), where('username', '==', raw)));
        const legacyOwner = legacySnap.docs.find((d) => d.id !== authUser.uid);
        if (legacyOwner) {
          toast({
            title: "Username already taken",
            description: "Choose another username. Each username belongs to one user only.",
            variant: "destructive",
          });
          return;
        }
        const key = encodeURIComponent(raw.toLowerCase());
        const nameRef = doc(db, 'usernames', key);
        const profileRef = doc(db, 'userProfiles', authUser.uid);
        await runTransaction(db, async (tx) => {
          const nameSnap = await tx.get(nameRef);
          if (nameSnap.exists() && nameSnap.data()?.uid !== authUser.uid) {
            throw new Error('USERNAME_TAKEN');
          }
          tx.set(nameRef, {
            uid: authUser.uid,
            username: raw,
            updatedAt: serverTimestamp(),
          });
          tx.set(profileRef, {
            userId: authUser.uid,
            username: raw,
            updatedAt: serverTimestamp(),
          }, { merge: true });
        });
        setIsEditingUsername(false);
        toast({
          title: "Username saved",
          description: "Your username now shows everywhere — chats, responses and listings.",
        });
      } else {
        await setDoc(doc(db, 'userProfiles', authUser.uid), {
          userId: authUser.uid,
          username: "",
          updatedAt: serverTimestamp()
        }, { merge: true });
        setIsEditingUsername(false);
        toast({
          title: "Username saved",
          description: "Your username now shows everywhere — chats, responses and listings.",
        });
      }
    } catch (error) {
      if (error instanceof Error && error.message === 'USERNAME_TAKEN') {
        toast({
          title: "Username already taken",
          description: "Choose another username. Each username belongs to one user only.",
          variant: "destructive",
        });
      } else {
        console.error('Error saving username:', error);
        toast({
          title: "Save failed",
          description: "Could not save the username. Please try again.",
          variant: "destructive",
        });
      }
    } finally {
      setSavingUsername(false);
    }
  };

  const handleUsernameEdit = () => {
    setIsEditingUsername(true);
  };

  // Profile picture: upload to Cloudinary, then persist the URL on the
  // profile doc (same merge-write pattern as the username).
  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-selecting the same file later
    if (!file || !authUser) return;
    if (!file.type.startsWith("image/")) {
      toast({ title: "Invalid file", description: "Please choose an image file.", variant: "destructive" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast({ title: "Image too large", description: "Please choose a photo under 5 MB.", variant: "destructive" });
      return;
    }
    setUploadingPhoto(true);
    try {
      const url = await uploadToCloudinaryUnsigned(file);
      if (!url) throw new Error("Upload returned no URL");
      // Timed write — a stalled Firestore connection must never leave the
      // spinner running forever (same hardening as sign-in/OTP flows).
      await firestoreWrite(
        setDoc(doc(db, "userProfiles", authUser.uid), {
          userId: authUser.uid,
          profilePicture: url,
          updatedAt: serverTimestamp(),
        }, { merge: true }),
        "Profile photo write"
      );
      setPhotoUrl(url);
      setShowPhotoActions(false);
      toast({ title: "Profile photo updated", description: "Your new photo is saved to your profile." });
    } catch (error) {
      console.error("Error uploading profile photo:", error);
      toast({
        title: "Upload failed",
        description: "Could not upload the photo. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  // Remove the saved profile picture (deleteField keeps the rest of the doc intact)
  const handlePhotoRemove = async () => {
    if (!authUser) return;
    setShowPhotoActions(false);
    try {
      await firestoreWrite(
        setDoc(doc(db, "userProfiles", authUser.uid), {
          profilePicture: deleteField(),
          updatedAt: serverTimestamp(),
        }, { merge: true }),
        "Profile photo remove"
      );
      setPhotoUrl("");
      toast({ title: "Profile photo removed" });
    } catch (error) {
      console.error("Error removing profile photo:", error);
      toast({
        title: "Could not remove photo",
        description: "Please try again.",
        variant: "destructive",
      });
    }
  };

  // Send OTP to the typed mobile number.
  const handlePhoneOtpSend = async () => {
    if (!authUser) return;
    const digits = phone.replace(/\D/g, "");
    const expectedLen = countryCode === "+91" ? 10 : 8;
    if (digits.length < expectedLen) {
      toast({ title: "Invalid number", description: "Enter a valid mobile number first.", variant: "destructive" });
      return;
    }
    setSendingOtp(true);
    try {
      const result = await sendPhoneOTP(`${countryCode}${digits}`);
      if (result?.error) return;
      setVerificationId(result.verificationId || null);
      setOtpListeners(["", "", "", "", "", ""]);
      setResendSeconds(60);
      setOtpStage(true);
      setTimeout(() => otpBoxRefs.current[0]?.focus(), 100);
    } finally {
      setSendingOtp(false);
    }
  };

  // Confirm the OTP — links the number to the account (Firebase-level
  // verification) and stores it on the profile so every form auto-fills it.
  const handlePhoneOtpConfirm = async () => {
    const code = otpListeners.join("");
    if (code.length < 6) {
      toast({ title: "Incomplete OTP", description: "Enter all 6 digits.", variant: "destructive" });
      return;
    }
    if (!verificationId) {
      toast({ title: "Session expired", description: "Request a new OTP.", variant: "destructive" });
      setOtpStage(false);
      return;
    }
    setConfirmingOtp(true);
    try {
      const result = await verifyPhoneOTP(code, verificationId);
      if (result?.error) return;   // already toasted inside verifyPhoneOTP
      // Firebase-level verification succeeded. Save to the profile in its own
      // try so a Firestore hiccup can never masquerade as a failed OTP.
      try {
        if (authUser) {
          await firestoreWrite(
            setDoc(doc(db, 'userProfiles', authUser.uid, 'private', 'profile'), {
              phone: phone.replace(/\D/g, ""),       // national digits, same shape the forms use
              countryCode: countryCode,
              phoneVerified: true,
              updatedAt: serverTimestamp()
            }, { merge: true }),
            "Phone verify profile write"
          );
        }
      } catch (writeError) {
        console.error('Phone verified but profile save failed:', writeError);
        toast({
          title: "Phone verified",
          description: "Your number is verified, but saving it to your profile failed. It may not auto-fill in forms yet — please try again.",
          variant: "destructive",
        });
      }
      // Pull the fresh user record so the linked number (and the hidden/verified
      // UI state above) updates immediately instead of waiting for a token refresh.
      await authUser?.reload().catch(() => {});
      setOtpListeners(["", "", "", "", "", ""]);
      setOtpStage(false);
      setVerificationId(null);
    } catch (error: any) {
      // verifyPhoneOTP handles its own errors — this catches anything else
      // (e.g. the reload above) so the spinner can never hang forever.
      // Distinct wording + code so this path is distinguishable from the
      // verifyPhoneOTP toast if it ever fires.
      console.error('OTP confirm flow failed:', error);
      toast({
        title: "Verification failed after OTP",
        description: `The code was checked, but a follow-up step failed (code: ${error?.code || 'none'}). Please try again.`,
        variant: "destructive",
      });
    } finally {
      setConfirmingOtp(false);
    }
  };

  // OTP box helpers (same pattern as the sign-in mobile page)
  const setOtpDigit = (index: number, raw: string) => {
    const digit = raw.replace(/\D/g, "").slice(-1);
    setOtpListeners((prev) => {
      const next = [...prev];
      next[index] = digit;
      return next;
    });
    if (digit && index < 5) otpBoxRefs.current[index + 1]?.focus();
  };

  const handleOtpPaste = (e: React.ClipboardEvent) => {
    const digits = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!digits) return;
    e.preventDefault();
    setOtpListeners(digits.split("").concat(Array(6 - digits.length).fill("")));
    otpBoxRefs.current[Math.min(digits.length, 5)]?.focus();
  };

  // Countdown the resend timer while the OTP boxes are open
  useEffect(() => {
    if (!otpStage || resendSeconds <= 0) return;
    const id = setInterval(() => setResendSeconds((s) => s - 1), 1000);
    return () => clearInterval(id);
  }, [otpStage, resendSeconds]);

  // Prefill the mobile number when the account already has a linked phone
  // (mobile-OTP sign-in) — only fills an empty field so edits always win.
  useEffect(() => {
    if (linkedPhone && !phone) {
      const digits = linkedPhone.replace(/\D/g, "");
      const national = digits.startsWith("91") && digits.length === 12 ? digits.slice(2) : digits;
      if (countryCode === "+91") {
        setPhone(national.slice(0, 10).replace(/(\d{5})(?=\d)/g, '$1 '));
      } else {
        setPhone(digits); // fall back to full digits; user can trim the code
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [linkedPhone]);

  // Handle profile save (edits from the verification card / edit mode)
  const handleProfileSave = async () => {
    if (!authUser || !fullName.trim()) return;
    
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'userProfiles', authUser.uid), {
        userId: authUser.uid,
        fullName: fullName.trim(),
        isProfileVerified: isProfileVerified,
        verificationStatus: verificationStatus,
        updatedAt: serverTimestamp()
      }, { merge: true });
      batch.set(doc(db, 'userProfiles', authUser.uid, 'private', 'profile'), {
        phone: phone.trim(),
        countryCode: countryCode,
        updatedAt: serverTimestamp()
      }, { merge: true });
      await batch.commit();
      
      // Exit edit mode after successful save
      setIsEditingProfile(false);
      
      toast({
        title: "Profile Updated",
        description: "Your profile has been updated successfully.",
      });
    } catch (error) {
      console.error('Error updating profile:', error);
      toast({
        title: "Update Failed",
        description: "Failed to update profile. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Handle edit button click
  const handleEditProfile = () => {
    setIsEditingProfile(true);
  };

  // Handle trust badge removal click - opens confirmation dialog
  const handleRemoveTrustBadgeClick = () => {
    setShowRemoveConfirmDialog(true);
  };

  // Handle trust badge removal confirmation
  const handleRemoveTrustBadge = async () => {
    if (!authUser) return;

    setIsRemoving(true);
    try {
      const profileRef = doc(db, 'userProfiles', authUser.uid);
      // Public doc only clears status; sensitive ID fields are removed from the private doc.
      await updateDoc(profileRef, {
        isProfileVerified: false,
        verificationStatus: deleteField(),
        verificationDate: deleteField(),
        updatedAt: serverTimestamp()
      });
      try {
        await updateDoc(doc(db, 'userProfiles', authUser.uid, 'private', 'profile'), {
          idType: deleteField(),
          idNumber: deleteField(),
          frontImageUrl: deleteField(),
          backImageUrl: deleteField(),
          frontImagePublicId: deleteField(),
          backImagePublicId: deleteField(),
          ocrVerification: deleteField(),
          verificationRequestedAt: deleteField(),
          verificationDate: deleteField(),
          updatedAt: serverTimestamp()
        });
      } catch (privateError) {
        console.warn('Private profile cleanup skipped:', privateError);
      }

      // Close dialog
      setShowRemoveConfirmDialog(false);
      setIsRemoving(false);

      toast({
        title: "Trust Badge Removed",
        description: "Your trust badge has been removed. You'll need to re-upload your ID to get the trust badge again.",
      });
    } catch (error) {
      console.error('Error removing trust badge:', error);
      setIsRemoving(false);
      toast({
        title: "Removal Failed",
        description: "Failed to remove trust badge. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Real-time ID number validation
  const validateIdNumber = (value: string, type: string) => {
    if (!type) return;
    
    const cleanIdNumber = value.replace(/[\s-]/g, '').toUpperCase();
    
    if (!cleanIdNumber) {
      setIdErrors(prev => ({ ...prev, idNumber: "" }));
      return;
    }
    
    let error = "";
    
    if (type === 'aadhaar') {
      if (!/^\d+$/.test(cleanIdNumber)) {
        error = "Aadhaar number must contain only digits";
      } else if (cleanIdNumber.length !== 12) {
        error = `Aadhaar number must be exactly 12 digits (current: ${cleanIdNumber.length})`;
      }
    } else if (type === 'pan') {
      if (cleanIdNumber.length !== 10) {
        error = `PAN must be exactly 10 characters (current: ${cleanIdNumber.length})`;
      } else if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanIdNumber)) {
        error = "PAN format: 5 letters + 4 digits + 1 letter (e.g., ABCDE1234F)";
      }
    } else if (type === 'passport') {
      if (cleanIdNumber.length !== 8) {
        error = `Passport number must be exactly 8 characters (current: ${cleanIdNumber.length})`;
      } else if (!/^[A-Z]{1}[0-9]{7}$/.test(cleanIdNumber)) {
        error = "Passport format: 1 letter + 7 digits (e.g., A1234567)";
      }
    } else if (type === 'driving_license') {
      if (cleanIdNumber.length < 10 || cleanIdNumber.length > 15) {
        error = `Driving License must be 10-15 characters (current: ${cleanIdNumber.length})`;
      } else if (!/^[A-Z0-9]+$/.test(cleanIdNumber)) {
        error = "Driving License must contain only letters and numbers";
      }
    } else if (type === 'voter_id') {
      if (cleanIdNumber.length !== 10) {
        error = `Voter ID must be exactly 10 characters (current: ${cleanIdNumber.length})`;
      } else if (!/^[A-Z0-9]+$/.test(cleanIdNumber)) {
        error = "Voter ID must contain only letters and numbers";
      }
    }
    
    if (error) {
      setIdErrors(prev => ({ ...prev, idNumber: error }));
    } else {
      setIdErrors(prev => ({ ...prev, idNumber: "" }));
    }
  };

  // Camera functions for ID upload
  const startCamera = async () => {
    try {
      const constraints: MediaStreamConstraints = {
        video: isMobile 
          ? { 
              facingMode: 'environment',
              width: { ideal: 1920, max: 1920 },
              height: { ideal: 1080, max: 1080 }
            }
          : {
              facingMode: 'user',
              width: { ideal: 1920, max: 1920 },
              height: { ideal: 1080, max: 1080 }
            }
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      setCameraStream(stream);
      setShowCameraModal(true);
      
      setTimeout(() => {
        if (cameraVideoRef && stream) {
          cameraVideoRef.srcObject = stream;
          cameraVideoRef.play().catch(err => console.error('Video play error:', err));
        }
      }, 100);
    } catch (error: any) {
      console.error('Error accessing camera:', error);
      let errorMessage = "Please allow camera access to take ID photos.";
      
      if (error.name === 'NotAllowedError' || error.name === 'PermissionDeniedError') {
        errorMessage = "Camera permission denied. Please enable camera access in your browser settings.";
      } else if (error.name === 'NotFoundError' || error.name === 'DevicesNotFoundError') {
        errorMessage = "No camera found. Please connect a camera device.";
      } else if (error.name === 'NotReadableError' || error.name === 'TrackStartError') {
        errorMessage = "Camera is already in use by another application.";
      }
      
      toast({
        title: "Camera Access Error",
        description: errorMessage,
        variant: "destructive",
      });
    }
  };

  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    if (cameraVideoRef) {
      cameraVideoRef.srcObject = null;
    }
    setShowCameraModal(false);
    setCapturedImage(null);
    setIsUploadingPhoto(false);
  };

  const capturePhoto = () => {
    if (!cameraVideoRef || !cameraStream) return;
    
    try {
      const canvas = document.createElement('canvas');
      const video = cameraVideoRef;
      
      canvas.width = video.videoWidth || 1920;
      canvas.height = video.videoHeight || 1080;
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        canvas.toBlob((blob) => {
          if (blob) {
            const imageUrl = URL.createObjectURL(blob);
            setCapturedImage(imageUrl);
          }
        }, 'image/jpeg', 0.95);
      }
    } catch (error) {
      console.error('Error capturing photo:', error);
      toast({
        title: "Capture Failed",
        description: "Failed to capture photo. Please try again.",
        variant: "destructive",
      });
    }
  };

  const useCapturedPhoto = async () => {
    if (!capturedImage) return;
    
    setIsUploadingPhoto(true);
    
    try {
      // Convert blob URL to File (exactly like file upload)
      const response = await fetch(capturedImage);
      const blob = await response.blob();
      const file = new File([blob], `id-photo-${Date.now()}.jpg`, { type: 'image/jpeg' });
      
      // Upload to Cloudinary as a private authenticated asset
      const uploaded = await uploadToCloudinaryPrivate(file);
      
      // Set state exactly like file upload does
      setIdFront(file);
      setIdFrontUrl(uploaded.url);
      setIdFrontPublicId(uploaded.publicId);
      setIdErrors(prev => ({ ...prev, idFront: "" }));
      setIdVerificationResult(null);
      
      // Close camera modal after successful upload
      stopCamera();
      
      toast({
        title: "Photo Uploaded",
        description: "ID photo captured and uploaded successfully!",
      });
    } catch (error) {
      console.error('Error uploading captured photo:', error);
      setIsUploadingPhoto(false);
      toast({
        title: "Upload Failed",
        description: "Failed to upload captured photo. Please try again.",
        variant: "destructive",
      });
    }
  };

  // Cleanup camera on unmount
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
      if (cameraVideoRef) {
        cameraVideoRef.srcObject = null;
      }
    };
  }, [cameraStream]);

  // Handle ID upload - SIMPLE APPROACH
  const handleIdUpload = async () => {
    if (!idFrontUrl || !idType || !idNumber) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields and upload front ID image.",
        variant: "destructive",
      });
      return;
    }
    
    // Validate ID format FIRST
    const newErrors: {[key: string]: string} = {};
    const cleanIdNumber = idNumber.replace(/[\s-]/g, '').toUpperCase();
    if (idType === 'aadhaar') {
      if (!/^\d{12}$/.test(cleanIdNumber)) {
        newErrors.idNumber = "Aadhaar number must be exactly 12 digits";
      }
    } else if (idType === 'pan') {
      if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanIdNumber)) {
        newErrors.idNumber = "PAN must be 10 characters: 5 letters + 4 digits + 1 letter";
      }
    } else if (idType === 'passport') {
      if (!/^[A-Z]{1}[0-9]{7}$/.test(cleanIdNumber)) {
        newErrors.idNumber = "Passport number must be 8 characters: 1 letter + 7 digits";
      }
    } else if (idType === 'driving_license') {
      if (cleanIdNumber.length < 10 || cleanIdNumber.length > 15 || !/^[A-Z0-9]{10,15}$/.test(cleanIdNumber)) {
        newErrors.idNumber = "Driving License must be 10-15 alphanumeric characters";
      }
    } else if (idType === 'voter_id') {
      if (cleanIdNumber.length !== 10 || !/^[A-Z0-9]{10}$/.test(cleanIdNumber)) {
        newErrors.idNumber = "Voter ID must be exactly 10 alphanumeric characters";
      }
    }
    
    if (Object.keys(newErrors).length > 0) {
      setIdErrors(newErrors);
      toast({
        title: "ID Validation Error",
        description: "Please fix the ID information errors before uploading.",
        variant: "destructive",
      });
      return;
    }
    
    // Check if verification has passed (required before upload)
    if (!idFrontUrl) {
      toast({
        title: "Image Required",
        description: "Please upload the ID image first.",
        variant: "destructive",
      });
      return;
    }
    
    if (!idVerificationResult || !idVerificationResult.matches) {
      toast({
        title: "Verification Required",
        description: "Please verify your ID first by clicking the 'Verify' button.",
        variant: "destructive",
      });
      return;
    }

    console.log('🚀 Starting ID upload process...');
    setIsUploading(true);
    setUploadProgress(10);

    try {
      // Use existing idFrontUrl (already uploaded during image upload)
      const frontImageUrl = idFrontUrl;
      
      if (!frontImageUrl) {
        toast({
          title: "Image Required",
          description: "Please upload the ID image first.",
          variant: "destructive",
        });
        setIsUploading(false);
        setUploadProgress(0);
        return;
      }
      
      console.log('✅ Using existing uploaded image:', frontImageUrl);
      setUploadProgress(75);

      console.log('💾 Storing verification data in Firestore...');
      setUploadProgress(90);

      // Sensitive verification data stays in the private profile subdocument.
      const privateProfileData = {
        phone: phone || "",
        countryCode,
        phoneVerified: isPhoneVerified,
        idType: idType,
        idNumber: idNumber,
        frontImageUrl: frontImageUrl,
        frontImagePublicId: idFrontPublicId || null,
        backImageUrl: null, // Removed back image requirement
        backImagePublicId: null,
        // Store OCR verification result - MANDATORY for AI approval
        ocrVerification: {
          verified: idVerificationResult?.matches === true,
          matches: idVerificationResult?.matches === true,
          extractedNumber: idVerificationResult?.extractedNumber || null,
          confidence: idVerificationResult?.confidence || 0,
          error: idVerificationResult?.error || null,
          verifiedAt: serverTimestamp()
        },
        verificationRequestedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      const publicProfileData = {
        userId: authUser.uid,
        fullName: fullName || authUser.displayName || "",
        isProfileVerified: false,
        verificationStatus: 'pending',
        verificationRequestedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      const profileData = { ...publicProfileData, ...privateProfileData };

      console.log('📝 Profile verification request ready to store');

      const batch = writeBatch(db);
      batch.set(doc(db, 'userProfiles', authUser.uid), publicProfileData, { merge: true });
      batch.set(doc(db, 'userProfiles', authUser.uid, 'private', 'profile'), privateProfileData, { merge: true });
      await batch.commit();
      console.log('✅ Profile verification request stored securely');
      setSubmittedProfileId(authUser.uid);

      // 🤖 AI Processing - Runs in background without interrupting user experience
      // Process the profile verification with AI in real-time (non-blocking)
      console.log('🤖 Profile: Starting AI processing for profile verification:', authUser.uid);
      realtimeAI.processProfileVerification(authUser.uid, profileData, { front: frontImageUrl, back: null })
        .then((result) => {
          if (result.success) {
            console.log('✅ AI: Profile auto-verified instantly!');
            // Create notification for successful verification
            createNotification('achievement', {
              title: '🎉 Trust Badge Verified!',
              message: 'Your profile has been verified and you now have a trust badge!',
              priority: 'high',
              actionUrl: '/profile',
              actionText: 'View Profile'
            });
            // Redirect back to listing creation if coming from there
            if (returnTo) {
              setTimeout(() => navigate(returnTo), 1500);
            }
          } else if (result.action === 'flagged') {
            console.log('⏳ AI: Profile flagged for manual review');
            // Create notification for manual review
            createNotification('enquiry_update', {
              title: '⏳ Trust Badge Under Review',
              message: 'Your profile verification is being reviewed by our team. You will be notified when approved.',
              priority: 'medium',
              actionUrl: '/profile',
              actionText: 'View Profile'
            });
            // Redirect back to listing creation if coming from there
            if (returnTo) {
              setTimeout(() => navigate(returnTo), 1500);
            }
          } else {
            console.log('❌ AI: Profile auto-rejected');
            // Create notification for rejection
            createNotification('enquiry_update', {
              title: '❌ Trust Badge Not Approved',
              message: 'Your profile verification was not approved. Please try again with clearer ID images.',
              priority: 'medium',
              actionUrl: '/profile',
              actionText: 'Try Again'
            });
            // Redirect back to listing creation if coming from there
            if (returnTo) {
              setTimeout(() => navigate(returnTo), 1500);
            }
          }
        })
        .catch((error) => {
          console.error('🤖 AI: Error processing profile verification:', error);
          // Create notification for error
          createNotification('enquiry_update', {
            title: '❌ Verification Error',
            message: 'There was an error processing your verification. Please try again.',
            priority: 'medium',
            actionUrl: '/profile',
            actionText: 'Try Again'
          });
          // Redirect back even on error
          if (returnTo) {
            setTimeout(() => navigate(returnTo), 1500);
          }
        });

      // Update local state
      setVerificationStatus('pending');
      setIsProfileVerified(false);

      setUploadProgress(100);
      toast({
        title: "ID Upload Successful!",
        description: "Your ID has been uploaded and is pending admin review. You'll get a verified badge once approved.",
      });

      // Redirect back to listing creation immediately after upload
      if (returnTo) {
        setTimeout(() => navigate(returnTo), 1500);
      }

      // Reset form
      setIdFront(null);
      setIdType("");
      setIdNumber("");

      console.log('🎉 ID upload process completed successfully!');

    } catch (error) {
      console.error('❌ Error uploading ID:', error);
      toast({
        title: "Upload Failed",
        description: "Failed to upload ID. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
      // Keep progress at 100 for a moment to show completion
      setTimeout(() => setUploadProgress(0), 2000);
    }
  };

  if (!authUser) {
    return <LoadingAnimation message="Loading your profile" />;
  }

  // No username set → neutral #userXXXX, never an email-derived name
  const Username = username.trim() || shortUserId(authUser.uid);

  return (
    <Layout>
      <div className="min-h-screen bg-gradient-to-br from-background to-muted/20">
        {/* Header - Matching Seller Form Background - Full Width */}
        <div className="bg-black text-white py-6 sm:py-12 lg:py-16 relative overflow-visible">
          <div className="max-w-4xl mx-auto px-1 sm:px-4 lg:px-8 relative z-10">
            {/* Spacer Section to Match Dashboard/Profile */}
            <div className="mb-4 sm:mb-6">
              <div className="flex items-center justify-between">
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() => returnTo ? navigate(returnTo) : window.history.back()}
                  className="p-2 sm:p-2 hover:bg-white/10 rounded-xl transition-colors relative z-50"
                >
                  <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                </Button>
                <div className="w-10 h-10"></div>
              </div>
            </div>
            
            {/* Profile Heading in Black Header */}
            <div className="flex justify-center items-center mb-4 sm:mb-6">
              <h1 className="text-lg sm:text-2xl lg:text-3xl xl:text-4xl font-black text-white tracking-tighter text-center drop-shadow-2xl dashboard-header-no-emoji">
                    <span className="bg-gradient-to-r from-white via-white to-blue-300 bg-clip-text text-transparent">{Username}</span>
              </h1>
            </div>
            
            {/* Content Card - Black Background */}
            <div className="bg-black rounded-lg p-4 sm:p-6 lg:p-8">
              <div className="text-center">
                <div className="flex justify-center items-center gap-3 sm:gap-4 mb-3 sm:mb-4 lg:mb-5">
                  {/* Username already shows in the big heading above — only the verified shield lives here */}
                  <h2 className="text-[10px] sm:text-xs lg:text-sm font-bold text-white tracking-tight inline-flex items-center gap-2 sm:gap-3">
                    {isProfileVerified && (
                      <Shield className="h-3 w-3 sm:h-3.5 sm:w-3.5 lg:h-4 lg:w-4 text-white" />
                    )}
                  </h2>
                </div>
                <p className="text-[8px] sm:text-[9px] lg:text-[10px] text-white text-center font-medium max-w-2xl mx-auto leading-relaxed">
                  {authUser.email}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Form - Inside Container */}
        <div className="max-w-2xl lg:max-w-5xl mx-auto px-3 sm:px-4 py-4 sm:py-8">

        {/* Profile picture, name and mobile number, grouped on one card */}
        <div className="relative mt-10 sm:mt-12 space-y-4 rounded-3xl sm:rounded-2xl border-[1.5px] border-black bg-white px-4 pb-4 pt-14 sm:px-5 sm:pb-5 sm:pt-16">
            {/* Profile picture — centered; tapping the circle opens a share-style menu card below it */}
            <div className="absolute left-1/2 top-0 z-20 flex -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-2.5">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowPhotoActions(true)}
                  disabled={uploadingPhoto}
                  aria-label={photoUrl ? "Profile photo options" : "Add profile photo"}
                  className="relative w-20 h-20 rounded-full border-[1.5px] border-black bg-white overflow-hidden flex items-center justify-center ring-[6px] ring-white disabled:opacity-60 shrink-0"
                >
                  {photoUrl ? (
                    <img loading="lazy" decoding="async" src={photoUrl} alt="Profile" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-10 h-10 text-black" />
                  )}
                  <span className="absolute bottom-2.5 right-2.5 w-6 h-6 rounded-full bg-black border-2 border-white flex items-center justify-center">
                    {uploadingPhoto ? <Loader2 className="w-3 h-3 text-white animate-spin" /> : <Camera className="w-3 h-3 text-white" />}
                  </span>
                </button>
                {showPhotoActions && (
                  <>
                    {/* Tap anywhere outside closes the menu — blurs + dims the background behind it */}
                    <div className="fixed inset-0 z-40 bg-black/20 backdrop-blur-[3px]" aria-hidden="true" onClick={() => setShowPhotoActions(false)} />
                    {/* Popup card holding the input-styled option buttons, anchored below the circle */}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 z-50 flex flex-col gap-2.5 min-w-[260px] bg-white border-2 border-black rounded-xl shadow-[0_8px_0_0_rgba(0,0,0,0.2)] p-4">
                      <button
                        type="button"
                        onClick={() => { setShowPhotoActions(false); photoInputRef.current?.click(); }}
                        className="w-full h-11 px-4 rounded-[12px] bg-white border-[1.5px] border-slate-200 shadow-[0_3px_0_0_rgba(0,0,0,0.14),0_0_11px_rgba(0,0,0,0.09),0_6px_14px_rgba(0,0,0,0.12)] hover:shadow-[0_4px_0_0_rgba(0,0,0,0.16),0_0_14px_rgba(0,0,0,0.11),0_8px_18px_rgba(0,0,0,0.14)] focus-visible:border-black transition-all duration-200 flex items-center gap-3 text-xs font-semibold text-slate-900"
                      >
                        <ImageIcon className="h-4 w-4 text-black" />
                        Choose image
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowPhotoActions(false); cameraInputRef.current?.click(); }}
                        className="w-full h-11 px-4 rounded-[12px] bg-white border-[1.5px] border-slate-200 shadow-[0_3px_0_0_rgba(0,0,0,0.14),0_0_11px_rgba(0,0,0,0.09),0_6px_14px_rgba(0,0,0,0.12)] hover:shadow-[0_4px_0_0_rgba(0,0,0,0.16),0_0_14px_rgba(0,0,0,0.11),0_8px_18px_rgba(0,0,0,0.14)] focus-visible:border-black transition-all duration-200 flex items-center gap-3 text-xs font-semibold text-slate-900"
                      >
                        <Camera className="h-4 w-4 text-black" />
                        Take image
                      </button>
                      {photoUrl && (
                        <button
                          type="button"
                          onClick={handlePhotoRemove}
                          className="w-full h-11 px-4 rounded-[12px] bg-white border-[1.5px] border-slate-200 shadow-[0_3px_0_0_rgba(0,0,0,0.14),0_0_11px_rgba(0,0,0,0.09),0_6px_14px_rgba(0,0,0,0.12)] hover:shadow-[0_4px_0_0_rgba(0,0,0,0.16),0_0_14px_rgba(0,0,0,0.11),0_8px_18px_rgba(0,0,0,0.14)] focus-visible:border-black transition-all duration-200 flex items-center gap-3 text-xs font-semibold text-red-600"
                        >
                          <Trash2 className="h-4 w-4 text-red-500" />
                          Remove
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handlePhotoSelect}
              />
              {/* Camera capture — opens the device camera directly (mobile) */}
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={handlePhotoSelect}
              />
            </div>

            {/* Username */}
            <div className="space-y-2">
              {!username.trim() && !isEditingUsername && (
                <p className="text-[10px] text-gray-400 font-normal">Unnamed users show as {shortUserId(authUser?.uid || "")}</p>
              )}
              <div className="flex gap-2">
                <Input
                  value={username}
                  // Usernames are letters/symbols only — digits are stripped as
                  // they're typed (also covers paste).
                  onChange={(e) => setUsername(e.target.value.replace(/[0-9]/g, ""))}
                  onBlur={() => {
                    if (isEditingUsername) {
                      handleUsernameSave();
                    }
                  }}
                  placeholder="Enter your username"
                  disabled={!isEditingUsername}
                  className="rounded-[12px] h-10 sm:h-12 min-h-[44px] flex-1 text-base font-medium bg-white border-[1.5px] border-slate-200 shadow-[0_3px_0_0_rgba(0,0,0,0.14),0_0_11px_rgba(0,0,0,0.09),0_6px_14px_rgba(0,0,0,0.12)] hover:shadow-[0_4px_0_0_rgba(0,0,0,0.16),0_0_14px_rgba(0,0,0,0.11),0_8px_18px_rgba(0,0,0,0.14)] focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15 focus-visible:shadow-[0_4px_0_0_rgba(0,0,0,0.16),0_0_16px_rgba(0,0,0,0.13),0_8px_20px_rgba(0,0,0,0.16)] transition-all duration-200 pl-4 pr-4 placeholder:text-gray-900 placeholder:font-semibold placeholder:text-[11px] text-slate-900 disabled:bg-gray-50 disabled:text-gray-600"
                  maxLength={30}
                />
                {isEditingUsername ? (
                  <Button
                    type="button"
                    onClick={handleUsernameSave}
                    disabled={savingUsername}
                    className="h-10 sm:h-12 min-w-[104px] px-4 text-xs bg-black hover:bg-gray-900 text-white font-black rounded-xl border-0 disabled:opacity-60 shrink-0"
                  >
                    {savingUsername ? (
                      <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-1" />
                    )}
                    Save
                  </Button>
                ) : (
                  <Button
                    type="button"
                    onClick={handleUsernameEdit}
                    className="h-10 sm:h-12 min-w-[104px] px-4 text-xs bg-black hover:bg-gray-900 text-white font-black rounded-xl border-0 shrink-0"
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    Edit
                  </Button>
                )}
              </div>
            </div>

            {/* Mobile number + OTP - only show for users who didn't sign in with phone */}
            {!linkedPhone && (
              <div className="space-y-2">
                {isPhoneVerified && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-green-600 font-bold">
                    <CheckCircle className="h-3 w-3" /> Verified
                  </span>
                )}
                <div className="flex gap-2">
                  <div className="flex gap-1.5 flex-1">
                    <div className="h-10 sm:h-12 min-h-[44px] shrink-0 flex items-center justify-center px-3 rounded-[12px] border-[1.5px] border-slate-200 bg-white text-black text-sm font-bold shadow-[0_3px_0_0_rgba(0,0,0,0.14),0_0_11px_rgba(0,0,0,0.09),0_6px_14px_rgba(0,0,0,0.12)]">🇮🇳 +91</div>
                    <Input
                      value={phone}
                      onChange={(e) => {
                        const digitsOnly = e.target.value.replace(/[^\d ]/g, "");
                        setPhone(countryCode === "+91" ? digitsOnly.replace(/(\d{5})(?=\d)/g, "$1 ").slice(0, 11) : digitsOnly);
                      }}
                      placeholder="Enter mobile number"
                      className="flex-1 min-w-0 rounded-[12px] h-10 sm:h-12 min-h-[44px] w-full text-base font-medium bg-white border-[1.5px] border-slate-200 shadow-[0_3px_0_0_rgba(0,0,0,0.14),0_0_11px_rgba(0,0,0,0.09),0_6px_14px_rgba(0,0,0,0.12)] hover:shadow-[0_4px_0_0_rgba(0,0,0,0.16),0_0_14px_rgba(0,0,0,0.11),0_8px_18px_rgba(0,0,0,0.14)] focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15 focus-visible:shadow-[0_4px_0_0_rgba(0,0,0,0.16),0_0_16px_rgba(0,0,0,0.13),0_8px_20px_rgba(0,0,0,0.16)] transition-all duration-200 pl-4 pr-4 placeholder:text-gray-900 placeholder:font-semibold placeholder:text-[11px] text-slate-900"
                      inputMode="numeric"
                      maxLength={countryCode === "+91" ? 11 : 14}
                      disabled={isPhoneVerified}
                    />
                  </div>
                  {!isPhoneVerified && (
                    <Button
                      type="button"
                      onClick={handlePhoneOtpSend}
                      disabled={!phone.trim() || sendingOtp || confirmingOtp}
                      className="h-10 sm:h-12 min-w-[104px] px-4 text-xs bg-black hover:bg-gray-900 text-white font-black rounded-xl border-0 disabled:opacity-60 shrink-0"
                    >
                      {sendingOtp ? (
                        <Loader2 className="h-4 w-4 mr-1 animate-spin" />
                      ) : (
                        <Shield className="h-4 w-4 mr-1" />
                      )}
                      Verify
                    </Button>
                  )}
                </div>

                {/* OTP boxes — appear under the phone input after Verify is clicked */}
                {otpStage && (
                  <div className="mt-3 rounded-2xl border-[1.5px] border-slate-200 bg-slate-50 p-3 space-y-3">
                    <p className="text-[11px] font-bold text-gray-700">
                      Enter the 6-digit code sent to {countryCode} {phone}
                    </p>
                    <div className="flex gap-2" onPaste={handleOtpPaste}>
                      {otpListeners.map((d, i) => (
                        <input
                          key={i}
                          ref={(el) => { otpBoxRefs.current[i] = el; }}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={d}
                          onChange={(e) => setOtpDigit(i, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Backspace" && !d && i > 0) otpBoxRefs.current[i - 1]?.focus();
                          }}
                          className="w-10 h-12 text-center text-base font-bold border-[1.5px] border-slate-200 rounded-xl bg-white focus:outline-none focus-visible:border-black focus-visible:ring-3 focus-visible:ring-black/15"
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={handlePhoneOtpSend}
                        disabled={resendSeconds > 0 || sendingOtp}
                        className="text-[11px] font-bold text-blue-600 disabled:text-gray-400 disabled:cursor-not-allowed"
                      >
                        {resendSeconds > 0 ? `Resend in ${resendSeconds}s` : "Resend OTP"}
                      </button>
                    </div>
                    <Button
                      type="button"
                      onClick={handlePhoneOtpConfirm}
                      disabled={confirmingOtp || otpListeners.join("").length < 6}
                      className="w-full h-10 text-xs sm:text-sm bg-black hover:bg-gray-900 text-white font-black rounded-2xl border-[0.5px] border-black disabled:opacity-60"
                    >
                      {confirmingOtp && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                      Confirm OTP
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>          {/* recaptcha anchor for Firebase phone auth (required, invisible) */}
        <div id="recaptcha-container" />

        <div className="mt-8 sm:mt-10" />

        {/* Straight back into the dashboard, above the verification card */}
        <div className="mt-4 sm:mt-6 flex justify-center">
          <Button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="inline-flex w-full max-w-md items-center justify-center gap-2.5 h-14 rounded-2xl bg-black hover:bg-gray-900 text-white font-black text-base sm:text-lg border-0 shadow-none hover:shadow-none active:shadow-none touch-manipulation select-none"
          >
            <LayoutDashboard className="h-5 w-5" />
            Dashboard
          </Button>
        </div>

        {/* Trust Badge Section - SIMPLE & CLEAN */}
        <Card className="mt-8 sm:mt-10 overflow-hidden rounded-3xl border border-black bg-white lg:min-h-[200px] shadow-[0_20px_44px_-30px_rgba(15,23,42,0.35)]">
          {/* Card Header — one calm line: the mark, then what the badge covers. */}
          <div className="border-b border-slate-200 bg-white px-4 py-4 sm:px-5 sm:py-5">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600 ring-1 ring-blue-100">
                <Shield className="h-5 w-5" strokeWidth={2.25} />
              </span>
              <p className="pt-1 text-[11px] sm:text-xs font-medium leading-relaxed text-slate-600">
                Verification badge for all the enquires, responses, listings etc.
              </p>
            </div>
          </div>
          {/* Card Content */}
          <CardContent className="p-4 sm:p-5 space-y-5 sm:space-y-6 relative">
            
            {/* Loading Animation - Distorted Blue Tick Forming */}
            {verifyingId && (
              <div className="absolute inset-0 bg-white/95 backdrop-blur-sm rounded-b-3xl sm:rounded-b-2xl z-50 p-6 sm:p-8 overflow-hidden">
                {/* Moving Tick - All Over Card */}
                <div 
                  className="absolute w-40 h-40 sm:w-48 sm:h-48 lg:w-56 lg:h-56"
                  style={{
                    animation: 'tickMoveAround 8s ease-in-out infinite',
                    WebkitAnimation: 'tickMoveAround 8s ease-in-out infinite',
                    transform: 'translateZ(0)',
                    WebkitTransform: 'translateZ(0)'
                  }}
                >
                  {/* Bright Bold Distorted Tick */}
                  <svg 
                    className="w-full h-full text-blue-400 drop-shadow-2xl"
                    viewBox="0 0 100 100"
                    style={{
                      filter: 'drop-shadow(0 0 10px rgba(59, 130, 246, 0.8)) drop-shadow(0 0 20px rgba(59, 130, 246, 0.6))',
                      animation: 'tickForming 2s ease-in-out infinite',
                      WebkitAnimation: 'tickForming 2s ease-in-out infinite'
                    }}
                  >
                    {/* Bold Distorted Tick */}
                    <path
                      d="M 20 50 L 40 70 L 80 30"
                      stroke="currentColor"
                      strokeWidth="12"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeDasharray="100"
                      style={{
                        strokeDashoffset: '100',
                        animation: 'tickDraw 2s ease-in-out infinite',
                        WebkitAnimation: 'tickDraw 2s ease-in-out infinite',
                        filter: 'drop-shadow(0 0 8px currentColor)'
                      }}
                    />
                    {/* Bold Pulsing Circles */}
                    <circle
                      cx="20"
                      cy="50"
                      r="5"
                      fill="currentColor"
                      style={{
                        animation: 'pulse 1.5s ease-in-out infinite',
                        WebkitAnimation: 'pulse 1.5s ease-in-out infinite',
                        filter: 'drop-shadow(0 0 6px currentColor)'
                      }}
                    />
                    <circle
                      cx="40"
                      cy="70"
                      r="5"
                      fill="currentColor"
                      style={{
                        animation: 'pulse 1.5s ease-in-out infinite 0.3s',
                        WebkitAnimation: 'pulse 1.5s ease-in-out infinite 0.3s',
                        filter: 'drop-shadow(0 0 6px currentColor)'
                      }}
                    />
                    <circle
                      cx="80"
                      cy="30"
                      r="5"
                      fill="currentColor"
                      style={{
                        animation: 'pulse 1.5s ease-in-out infinite 0.6s',
                        WebkitAnimation: 'pulse 1.5s ease-in-out infinite 0.6s',
                        filter: 'drop-shadow(0 0 6px currentColor)'
                      }}
                    />
                  </svg>
                  
                  {/* Bright Glowing Background */}
                  <div 
                    className="absolute inset-0 rounded-full bg-blue-300 opacity-50 blur-xl"
                    style={{
                      animation: 'pulseGlow 2s ease-in-out infinite',
                      WebkitAnimation: 'pulseGlow 2s ease-in-out infinite',
                      transform: 'scale(1.3)',
                      WebkitTransform: 'scale(1.3)'
                    }}
                  ></div>
                </div>
                
                {/* Countdown - Large Transparent Overlapping */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div 
                    className="text-[90px] sm:text-[130px] lg:text-[160px] font-black text-white/15 tabular-nums select-none"
                    style={{
                      WebkitTextStroke: '1px #000000'
                    } as React.CSSProperties}
                  >
                    {verificationCountdown}
                  </div>
                </div>
                
                {/* Verifying Text - Bottom */}
                <div className="absolute bottom-6 sm:bottom-8 left-1/2 transform -translate-x-1/2 text-center w-full px-6">
                  <p className="text-sm sm:text-base text-gray-700 font-semibold mb-1">
                    Verifying your ID...
                  </p>
                  <p className="text-[7px] sm:text-[10px] text-gray-600 font-medium leading-tight mb-1">
                    Your ID remains securely encrypted and will be verified within a few minutes.
                  </p>
                  <p className="text-[7px] sm:text-[10px] text-gray-600 font-medium leading-tight">
                    Don't press back
                  </p>
                </div>
              </div>
            )}
            
            {/* VERIFIED PROFILE - Show only success message */}
            {verificationStatus === 'approved' && (
              <div className="rounded-2xl border border-black/20 bg-blue-50 p-4 sm:p-5 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-600 text-white ring-4 ring-blue-100">
                  <CheckCircle className="h-6 w-6" strokeWidth={2.5} />
                </div>
                <h3 className="text-lg sm:text-xl font-bold tracking-tight text-blue-900">Profile Verified!</h3>
                <div className="mt-2">
                  <Badge variant="secondary" className="border border-blue-200 bg-white text-[11px] font-bold text-blue-700">
                    <Shield className="h-3 w-3 mr-1.5" strokeWidth={2.5} />
                    Verified Profile
                  </Badge>
                </div>
                <div className="mt-3">
                  <Button
                    onClick={handleRemoveTrustBadgeClick}
                    variant="outline"
                    className="h-9 rounded-full border-red-200 bg-white px-3.5 text-[11px] font-bold text-red-600 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                    Remove Trust Badge
                  </Button>
                </div>
              </div>
            )}

            {/* PENDING VERIFICATION */}
            {verificationStatus === 'pending' && (
              <div className="rounded-2xl border border-black/20 bg-amber-50 p-4 sm:p-5 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                  <div className="animate-spin rounded-full h-5 w-5 border-2 border-amber-600 border-t-transparent"></div>
                </div>
                <h3 className="text-base sm:text-lg font-bold tracking-tight text-amber-900">Verification Pending</h3>
                <p className="mt-1 text-[11px] sm:text-xs leading-relaxed text-amber-800">
                  Your ID has been uploaded and is under admin review.
                </p>
                <div className="mt-3">
                  <Button
                    onClick={handleRemoveTrustBadgeClick}
                    variant="outline"
                    className="h-9 rounded-full border-red-200 bg-white px-3.5 text-[11px] font-bold text-red-600 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                    Remove Trust Badge
                  </Button>
                </div>
              </div>
            )}

            {/* REJECTED VERIFICATION - Only show if image is actually unclear/blurry (OCR error indicates unclear image) */}
            {verificationStatus === 'rejected' && 
             (!idVerificationResult || !idVerificationResult.matches) && 
             idVerificationResult?.error && 
             (idVerificationResult.error.toLowerCase().includes('unclear') || 
              idVerificationResult.error.toLowerCase().includes('blur') ||
              idVerificationResult.error.toLowerCase().includes('not clear') ||
              idVerificationResult.error.toLowerCase().includes('image quality')) && (
              <div className="rounded-2xl border border-black/20 bg-red-50 p-4 sm:p-5 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
                  <XCircle className="h-6 w-6" strokeWidth={2.5} />
                </div>
                <h3 className="text-base sm:text-lg font-bold tracking-tight text-red-900">Verification Rejected</h3>
                <p className="mt-1 text-[11px] sm:text-xs leading-relaxed text-red-800">
                  Your trust badge request was rejected. Please upload a clearer image and try again.
                </p>
              </div>
            )}

            {/* ID VERIFICATION SUCCESS - Deconstructed Blue Tick Animation */}
            {idVerificationResult && idVerificationResult.matches && !verifyingId && verificationStatus !== 'approved' && (
              <div className="mb-4 sm:mb-6 flex flex-col items-center justify-center overflow-visible rounded-2xl border border-black/20 bg-blue-50 p-5 sm:p-6 text-center">
                <div 
                  className="w-24 h-24 sm:w-32 sm:h-32 bg-gradient-to-br from-blue-600 via-blue-500 to-blue-700 flex items-center justify-center mb-4 sm:mb-5 shadow-lg relative rounded-full"
                  style={{
                    animation: 'circleReconstruct 1.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards, pulseGlow 2.5s ease-in-out infinite 1.5s, float 3s ease-in-out infinite 2.5s',
                    WebkitAnimation: 'circleReconstruct 1.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards, pulseGlow 2.5s ease-in-out infinite 1.5s, float 3s ease-in-out infinite 2.5s',
                    transform: 'translateZ(0)',
                    WebkitTransform: 'translateZ(0)',
                    willChange: 'transform, box-shadow, border-radius'
                  }}
                >
                  {/* Particle effects - deconstructed pieces assembling */}
                  {[...Array(6)].map((_, i) => {
                    const angle = (i * 60) * Math.PI / 180;
                    const distance = 45;
                    return (
                      <div
                        key={i}
                        className="absolute w-3 h-3 bg-blue-400 rounded-full"
                        style={{
                          left: '50%',
                          top: '50%',
                          transform: `translate(-50%, -50%) translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px)`,
                          WebkitTransform: `translate(-50%, -50%) translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance}px)`,
                          animation: `particleAssemble 1.2s ease-out ${i * 0.1}s forwards`,
                          WebkitAnimation: `particleAssemble 1.2s ease-out ${i * 0.1}s forwards`,
                          transformOrigin: 'center',
                          WebkitTransformOrigin: 'center',
                          willChange: 'transform, opacity'
                        }}
                      />
                    );
                  })}
                  <CheckCircle 
                    className="h-16 w-16 sm:h-20 sm:w-20 text-white relative z-10 drop-shadow-lg"
                    style={{
                      animation: 'checkmarkReconstruct 1.5s cubic-bezier(0.34, 1.56, 0.64, 1) 0.4s both',
                      WebkitAnimation: 'checkmarkReconstruct 1.5s cubic-bezier(0.34, 1.56, 0.64, 1) 0.4s both',
                      transform: 'translateZ(0)',
                      WebkitTransform: 'translateZ(0)',
                      willChange: 'transform, opacity'
                    }}
                  />
                </div>
                <h3 className="text-base sm:text-lg font-bold tracking-tight text-blue-900">
                  ID Verified Successfully!
                </h3>
              </div>
            )}

            {/* UPLOAD FORM - Hide after profile is verified or when verification succeeds (only show for unverified users) */}
            {!isProfileVerified && 
             verificationStatus !== 'approved' && 
             verificationStatus !== 'verified' && 
             verificationStatus !== 'completed' && 
             !(idVerificationResult && idVerificationResult.matches && !verifyingId) &&
             (!verificationStatus || verificationStatus === 'rejected') ? (
              <>
                <div className="space-y-1 sm:space-y-2">
                  {/* <Label htmlFor="fullName" className="text-xs sm:text-sm">Full name</Label> */}
                  <Input
                    id="fullName"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    onBlur={async () => {
                      if (!authUser) return;
                      try {
                        await setDoc(doc(db, 'userProfiles', authUser.uid), {
                          userId: authUser.uid,
                          fullName: fullName.trim() || "",
                          updatedAt: serverTimestamp()
                        }, { merge: true });
                      } catch (e) {
                        console.error('Error saving full name:', e);
                      }
                    }}
                    placeholder="Enter your name"
                    className="rounded-xl h-11 sm:h-12 min-h-[44px] w-full text-[13px] font-medium bg-white border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300 focus-visible:border-black focus-visible:ring-0 focus-visible:shadow-none transition-colors duration-200 pl-4 pr-4 placeholder:text-slate-400 placeholder:font-normal placeholder:text-[12px] text-slate-900 relative z-10"
                    required
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-8 sm:gap-10 lg:gap-8">
                  <div className="space-y-1 sm:space-y-2">
                    {/* <Label htmlFor="idType" className="text-xs sm:text-sm">ID Type</Label> */}
                        <Select value={idType} onValueChange={(value) => {
                          setIdType(value);
                          if (idNumber && value) {
                            validateIdNumber(idNumber, value);
                          } else {
                            setIdErrors(prev => ({ ...prev, idNumber: "" }));
                          }
                          setIdVerificationResult(null);
                        }} disabled={verifyingId || isUploading}>
                      <SelectTrigger className="rounded-xl h-11 sm:h-12 min-h-[44px] w-full text-[13px] font-medium bg-white border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300 focus-visible:border-black focus-visible:ring-0 focus-visible:shadow-none transition-colors duration-200 pl-4 pr-4 data-[placeholder]:text-slate-400 data-[placeholder]:font-normal data-[placeholder]:text-[12px] text-slate-900 relative z-10" disabled={verifyingId || isUploading}>
                        <SelectValue placeholder="Select ID type" />
                      </SelectTrigger>
                        <SelectContent>
                        <SelectItem value="aadhaar">Aadhaar Card</SelectItem>
                        <SelectItem value="pan">PAN Card</SelectItem>
                        <SelectItem value="passport">Passport</SelectItem>
                        <SelectItem value="driving_license">Driving License</SelectItem>
                        <SelectItem value="voter_id">Voter ID Card</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1 sm:space-y-2">
                    {/* <Label htmlFor="idNumber" className="text-xs sm:text-sm">ID Number</Label> */}
                    <Input
                      id="idNumber"
                      value={idNumber}
                      onChange={(e) => {
                        let value = e.target.value.toUpperCase();
                        
                        // Auto-format Aadhaar: add space after every 4 digits
                        if (idType === 'aadhaar') {
                          // Remove all spaces first
                          const digitsOnly = value.replace(/\s/g, '');
                          // Add space after every 4 digits
                          value = digitsOnly.replace(/(\d{4})(?=\d)/g, '$1 ');
                        }
                        
                        setIdNumber(value);
                        if (idType) {
                          validateIdNumber(value, idType);
                        }
                        setIdVerificationResult(null);
                      }}
                      placeholder={idType === 'aadhaar' ? "Enter 12 digits (e.g., 1234 5678 9012)" : "Enter ID number"}
                      className="rounded-xl h-11 sm:h-12 min-h-[44px] w-full text-[13px] font-medium bg-white border border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-300 focus-visible:border-black focus-visible:ring-0 focus-visible:shadow-none transition-colors duration-200 pl-4 pr-4 placeholder:text-slate-400 placeholder:font-normal placeholder:text-[12px] text-slate-900 relative z-10"
                      disabled={verifyingId || isUploading}
                    />
                    {idErrors.idNumber && !idVerificationResult && (
                      <span className="text-xs text-red-500 flex items-center">
                        <XCircle className="h-3 w-3 mr-1" />
                        {idErrors.idNumber}
                      </span>
                    )}
                    {/* ID Verification Status - Enhanced Design */}
                    {verifyingId && (
                      <div ref={inlineVerificationRef} className="mt-2 sm:mt-3 p-3 sm:p-4 bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 border-2 border-blue-200 rounded-xl shadow-sm">
                        <div className="flex items-center gap-3 sm:gap-4">
                          {/* Animated Spinner */}
                          <div className="relative flex-shrink-0">
                        <div 
                              className="h-8 w-8 sm:h-10 sm:w-10 border-4 border-blue-200 border-t-blue-600 rounded-full flex-shrink-0"
                          style={{
                                animation: 'spin 0.8s linear infinite',
                                WebkitAnimation: 'spin 0.8s linear infinite'
                          }}
                        ></div>
                            <div 
                              className="absolute inset-0 h-8 w-8 sm:h-10 sm:w-10 border-4 border-transparent border-r-purple-500 rounded-full opacity-50"
                              style={{
                                animation: 'spin 1.2s linear infinite reverse',
                                WebkitAnimation: 'spin 1.2s linear infinite reverse'
                              }}
                            ></div>
                          </div>
                          
                          {/* Text and Countdown */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs sm:text-sm font-semibold text-blue-700">
                                Verifying ID number with image...
                              </span>
                              {/* Animated Countdown Badge */}
                              <div className="inline-flex items-center gap-1 px-2 py-0.5 sm:px-2.5 sm:py-1 bg-blue-600 text-white rounded-full shadow-sm">
                                <div className="h-1.5 w-1.5 sm:h-2 sm:w-2 bg-white rounded-full animate-pulse"></div>
                                <span className="text-[10px] sm:text-xs font-bold tabular-nums">
                                  {verificationCountdown}s
                                </span>
                              </div>
                            </div>
                            {/* Progress Bar */}
                            <div className="mt-2 w-full bg-blue-100 rounded-full h-1.5 sm:h-2 overflow-hidden">
                              <div 
                                className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-purple-500 rounded-full transition-all duration-1000 ease-out"
                                style={{ width: `${((60 - verificationCountdown) / 60) * 100}%` }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                    {idVerificationResult && !verifyingId && !idVerificationResult.matches && (
                      <div className="flex items-start gap-1.5 sm:gap-2 mt-1 text-red-600">
                        <XCircle className="h-3 w-3 sm:h-4 sm:w-4 flex-shrink-0 mt-0.5" />
                        <span className="break-words leading-relaxed text-[10px] sm:text-sm">{idVerificationResult.error}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* ID Upload - Single Slot with Camera */}
                <div className="space-y-2.5">
                  {/* <Label htmlFor="idFront" className="text-xs sm:text-sm font-semibold text-slate-700">
                    ID Document *
                  </Label> */}
                  
                  {/* Upload Button - Shows native mobile options (Choose image, Take photo, etc.) */}
                  <div className="mb-3 sm:mb-2">
                    <input
                      type="file"
                      id="idFront"
                      accept="image/*"
                      disabled={verifyingId || isUploading || (idFront || idFrontUrl)}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setIdFront(null);
                        setIdFrontUrl("");
                        setIdFrontPublicId("");
                        setIdErrors(prev => ({ ...prev, idFront: "" }));
                        setIdVerificationResult(null);
                        
                        try {
                          const uploaded = await uploadToCloudinaryPrivate(file);
                          setIdFront(file);
                          setIdFrontUrl(uploaded.url);
                          setIdFrontPublicId(uploaded.publicId);
                          setIdVerificationResult(null);
                        } catch (error) {
                          console.error('Error uploading ID:', error);
                          setIdFront(null);
                          setIdFrontUrl("");
                          setIdFrontPublicId("");
                          toast({
                            title: "Upload Failed",
                            description: "Failed to upload image. Please try again.",
                            variant: "destructive",
                          });
                        }
                      }}
                      className="hidden"
                    />
                    
                    {/* Upload Button - Full Width */}
                    <label
                      htmlFor="idFront"
                      className={`w-full h-14 min-h-[48px] rounded-xl border-2 border-dashed transition-all duration-200 flex items-center justify-center cursor-pointer touch-manipulation relative overflow-hidden ${
                        verifyingId || isUploading || (idFront || idFrontUrl)
                          ? 'border-black/15 bg-slate-50 cursor-not-allowed opacity-60'
                          : 'border-black/35 bg-slate-50 hover:border-black hover:bg-white focus-within:border-black focus-within:ring-2 focus-within:ring-slate-900/10 active:scale-[0.99]'
                      }`}
                      onClick={(e) => {
                        if (verifyingId || isUploading || (idFront || idFrontUrl)) {
                          e.preventDefault();
                        }
                      }}
                    >
                      <div className="flex items-center gap-2 relative z-10">
                        <Upload className="h-4 w-4 text-slate-500" strokeWidth={2.25} />
                        <span className="text-[12px] font-semibold text-slate-700">ID upload</span>
                      </div>
                    </label>
                  </div>
                  
                  {/* Image Upload Status - Text Only */}
                  {(idFront || idFrontUrl) && (
                    <div className="w-full rounded-xl border border-black/15 bg-white p-2.5 sm:p-3 flex items-center justify-between transition-colors duration-200 relative overflow-hidden">
                      <div className="flex items-center gap-2.5 flex-1 min-w-0 relative z-10">
                        {/* Success icon */}
                        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
                          <CheckCircle className="h-4 w-4 text-white" strokeWidth={2.5} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-[12px] font-bold text-slate-900 truncate leading-tight">ID Image Uploaded</p>
                          <p className="text-[10px] text-slate-500 mt-0.5">Ready for verification</p>
                        </div>
                      </div>
                      {/* Remove Button - Sleek Design */}
                      <button
                        type="button"
                        onClick={() => {
                          setIdFront(null);
                          setIdFrontUrl("");
                          setIdVerificationResult(null);
                        }}
                        className="rounded-lg p-2 bg-red-50 text-red-600 hover:bg-red-100 active:bg-red-200 transition-colors touch-manipulation disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center relative z-10"
                        disabled={verifyingId}
                        aria-label="Remove image"
                      >
                        <X className="h-4 w-4 sm:h-5 sm:w-5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Improved Progress Bar */}
                {uploadProgress > 0 && (
                  <div className="rounded-xl border border-black/15 bg-slate-50 p-3 sm:p-4">
                    <div className="mb-2">
                      <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                        <span>Uploading ID...</span>
                        <span className="tabular-nums">{uploadProgress}%</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                        <div 
                          className="bg-slate-900 h-1.5 rounded-full transition-all duration-300 ease-out"
                          style={{ width: `${uploadProgress}%` }}
                        ></div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                      <div className="animate-spin rounded-full h-3 w-3 border-2 border-slate-900 border-t-transparent"></div>
                      <span className="font-bold">
                        {uploadProgress < 25 && "Preparing upload..."}
                        {uploadProgress >= 25 && uploadProgress < 75 && "Uploading ID..."}
                        {uploadProgress >= 75 && uploadProgress < 100 && "Saving to database..."}
                        {uploadProgress === 100 && "Upload complete!"}
                      </span>
                    </div>
                  </div>
                )}

                {/* Combined Verify & Upload Button */}
                <Button
                  onClick={async () => {
                    // If verification hasn't passed, verify first
                    if (!idVerificationResult || !idVerificationResult.matches) {
                      // Verify step - check if we have file or URL
                      if ((!idFront && !idFrontUrl) || !idType || !idNumber) {
                        toast({
                          title: "Missing Information",
                          description: "Please fill in all required fields and upload ID image.",
                          variant: "destructive",
                        });
                        return;
                      }
                      
                      // CRITICAL: Set countdown and disable button FIRST - before any async operations
                      // This ensures immediate UI feedback
                      flushSync(() => {
                        setVerificationCountdown(60);
                        setVerifyingId(true);
                        setIdErrors(prev => ({ ...prev, idNumber: "" }));
                        setIdVerificationResult(null);
                      });
                      
                      // Scroll inline verification countdown into view on mobile (non-intrusive)
                      setTimeout(() => {
                        if (inlineVerificationRef.current) {
                          inlineVerificationRef.current.scrollIntoView({
                            behavior: 'smooth',
                            block: 'center',
                            inline: 'nearest'
                          });
                        }
                      }, 200);
                      
                      // Now do async operations (upload image if needed)
                      let imageUrl = idFrontUrl;
                      if (!imageUrl && idFront) {
                        try {
                          const uploaded = await uploadToCloudinaryPrivate(idFront);
                          imageUrl = uploaded.url;
                          setIdFrontUrl(uploaded.url);
                          setIdFrontPublicId(uploaded.publicId);
                          setIdFrontUrl(imageUrl);
                        } catch (error) {
                          console.error('Error uploading ID:', error);
                          setVerifyingId(false);
                          setVerificationCountdown(60);
                          toast({
                            title: "Upload Failed",
                            description: "Failed to upload image. Please try again.",
                            variant: "destructive",
                          });
                          return;
                        }
                      }
                      
                      if (!imageUrl) {
                        setVerifyingId(false);
                        setVerificationCountdown(60);
                        toast({
                          title: "Image Required",
                          description: "Please upload the ID image first.",
                          variant: "destructive",
                        });
                        return;
                      }
                      
                      // Validate format
                      const newErrors: {[key: string]: string} = {};
                      const cleanIdNumber = idNumber.replace(/[\s-]/g, '').toUpperCase();
                      if (idType === 'aadhaar') {
                        if (!/^\d{12}$/.test(cleanIdNumber)) {
                          newErrors.idNumber = "Aadhaar number must be exactly 12 digits";
                        }
                      } else if (idType === 'pan') {
                        if (!/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(cleanIdNumber)) {
                          newErrors.idNumber = "PAN must be 10 characters: 5 letters + 4 digits + 1 letter";
                        }
                      } else if (idType === 'passport') {
                        if (!/^[A-Z]{1}[0-9]{7}$/.test(cleanIdNumber)) {
                          newErrors.idNumber = "Passport number must be 8 characters: 1 letter + 7 digits";
                        }
                      } else if (idType === 'driving_license') {
                        if (cleanIdNumber.length < 10 || cleanIdNumber.length > 15 || !/^[A-Z0-9]{10,15}$/.test(cleanIdNumber)) {
                          newErrors.idNumber = "Driving License must be 10-15 alphanumeric characters";
                        }
                      } else if (idType === 'voter_id') {
                        if (cleanIdNumber.length !== 10 || !/^[A-Z0-9]{10}$/.test(cleanIdNumber)) {
                          newErrors.idNumber = "Voter ID must be exactly 10 alphanumeric characters";
                        }
                      }
                      
                      if (Object.keys(newErrors).length > 0) {
                        setVerifyingId(false);
                        setVerificationCountdown(60);
                        setIdErrors(newErrors);
                        toast({
                          title: "ID Validation Error",
                          description: "Please fix the ID information errors before verifying.",
                          variant: "destructive",
                        });
                        return;
                      }
                      
                      try {
                        const verification = await verifyIdNumberMatch(
                          imageUrl,
                          idNumber,
                          idType
                        );
                        
                        setIdVerificationResult(verification);
                        
                        if (!verification.matches) {
                          setIdErrors(prev => ({ 
                            ...prev, 
                            idNumber: verification.error || 'ID number does not match the image' 
                          }));
                          toast({
                            title: "Verification Failed",
                            description: verification.error || "ID number does not match the uploaded image.",
                            variant: "destructive",
                          });
                        } else {
                          toast({
                            title: "Verification Successful",
                            description: "ID Verified Successfully! Click Get Trust Badge Now",
                          });
                        }
                      } catch (error) {
                        console.error('Error verifying ID:', error);
                        toast({
                          title: "Verification Error",
                          description: "Failed to verify ID number. Please try again.",
                          variant: "destructive",
                        });
                      } finally {
                        setVerifyingId(false);
                        setVerificationCountdown(60);
                      }
                    } else {
                      // Verification passed - user clicked button again to upload
                      // This is a SEPARATE click - only upload, do NOT verify again
                      handleIdUpload();
                    }
                  }}
                  disabled={
                    !idType || 
                    !idNumber || 
                    (!idFront && !idFrontUrl) || 
                    isUploading || 
                    verifyingId ||
                    (idErrors.idNumber && idErrors.idNumber.length > 0)
                  }
                  className="w-full h-12 rounded-full bg-slate-900 hover:bg-black text-white text-[12.5px] font-bold border-0 shadow-none hover:shadow-none active:shadow-none transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden"
                >
                  {/* Physical button depth effect */}
                  <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent rounded-2xl pointer-events-none" />
                  {/* Shimmer effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none rounded-2xl" />
                  {verifyingId ? (
                    <>
                      <div 
                        className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2 border-2 border-white border-t-transparent rounded-full flex-shrink-0 relative z-10"
                        style={{
                          animation: 'spin 1s linear infinite',
                          WebkitAnimation: 'spin 1s linear infinite'
                        }}
                      ></div>
                      <span className="relative z-10">Verifying...</span>
                    </>
                  ) : isUploading ? (
                    <>
                      <Upload className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2 relative z-10" />
                      <span className="relative z-10">Uploading...</span>
                    </>
                  ) : (idVerificationResult && idVerificationResult.matches) ? (
                    <>
                      <span className="relative z-10">Get Trust Badge</span>
                    </>
                  ) : (
                    <>
                      <Shield className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2 relative z-10" />
                      <span className="relative z-10">Verify</span>
                    </>
                  )}
                </Button>

              </>
            ) : null}

            {/* Upload Button - Show when verification succeeds */}
            {idVerificationResult && idVerificationResult.matches && !verifyingId && verificationStatus !== 'approved' && (
              <Button
                onClick={handleIdUpload}
                disabled={isUploading}
                className="w-full h-12 mt-4 rounded-full bg-slate-900 hover:bg-black text-white text-[12.5px] font-bold border-0 shadow-none transition-colors duration-200 disabled:opacity-50 disabled:cursor-not-allowed relative overflow-hidden group"
              >
                {/* Physical button depth effect */}
                <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent rounded-2xl pointer-events-none" />
                {/* Shimmer effect */}
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none rounded-2xl" />
                {isUploading ? (
                  <>
                    <Upload className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2 relative z-10" />
                    <span className="relative z-10">Uploading...</span>
                  </>
                ) : (
                  <>
                    <span className="relative z-10">Get Trust Badge</span>
                  </>
                )}
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Security Dashboard */}
        <SecurityDashboard
          enquiries={enquiries}
          sellerSubmissions={sellerSubmissions}
          className="mt-4 sm:mt-6"
        />

        </div>
      </div>

      {/* Remove Trust Badge Confirmation Dialog */}
      <Dialog open={showRemoveConfirmDialog} onOpenChange={setShowRemoveConfirmDialog}>
        <DialogContent className="w-[90%] max-w-[90%] sm:max-w-md sm:w-auto p-3 sm:p-6 border-8 border-black !mx-0">
          <DialogHeader className="space-y-1.5 sm:space-y-3">
            <div className="flex items-center justify-center w-10 h-10 sm:w-14 sm:h-14 mx-auto bg-red-100 rounded-full">
              <Trash2 className="h-5 w-5 sm:h-7 sm:w-7 text-red-600" />
            </div>
            <DialogTitle className="text-sm sm:text-lg font-bold text-center">
              Remove Trust Badge?
            </DialogTitle>
            <DialogDescription className="text-[10px] sm:text-sm text-center text-gray-600 leading-relaxed">
              Are you sure you want to remove your trust badge? This will:
              <ul className="mt-1.5 sm:mt-3 space-y-0.5 sm:space-y-1.5 text-left list-disc list-inside text-[10px] sm:text-sm">
                <li>Delete your ID information</li>
                <li>Remove the blue verified icon from all your enquiries</li>
                <li>Require you to re-upload your ID to get the trust badge again</li>
              </ul>
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-3 mt-3 sm:mt-6">
            <Button
              onClick={() => setShowRemoveConfirmDialog(false)}
              variant="outline"
              className="w-full sm:w-auto h-8 sm:h-10 text-[10px] sm:text-sm px-3 sm:px-6 !bg-white !text-black !border-black hover:!bg-gray-50"
              disabled={isRemoving}
            >
              Cancel
            </Button>
            <Button
              onClick={handleRemoveTrustBadge}
              variant="destructive"
              className="w-full sm:w-auto h-8 sm:h-10 text-[10px] sm:text-sm px-3 sm:px-6 !bg-red-600 !text-white hover:!bg-red-700 !border-[0.5px] !border-red-800"
              style={{ backgroundColor: '#dc2626', borderColor: '#991b1b' }}
              disabled={isRemoving}
            >
              {isRemoving ? (
                <>
                  <span className="mr-2">Removing...</span>
                </>
              ) : (
                <>
                  <Trash2 className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                  Remove Trust Badge
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Camera Modal - Mobile Optimized */}
      {showCameraModal && (
        <div 
          className={`fixed inset-0 bg-black ${isMobile ? 'bg-opacity-100' : 'bg-opacity-90'} z-50 flex items-center justify-center ${isMobile ? 'p-0' : 'p-2 sm:p-4'}`}
          onClick={(e) => {
            if (e.target === e.currentTarget && !isUploadingPhoto && !isMobile) {
              stopCamera();
            }
          }}
        >
          <div className={`${isMobile ? 'w-full h-full rounded-none' : 'bg-white rounded-xl max-w-2xl w-full max-h-[90vh]'} overflow-hidden flex flex-col`}>
            {/* Header - Mobile Optimized */}
            <div className={`flex items-center justify-between ${isMobile ? 'p-4 bg-black/80 backdrop-blur-sm' : 'p-3 sm:p-4 border-b bg-white'}`}>
              <h3 className={`${isMobile ? 'text-lg text-white' : 'text-base sm:text-lg font-bold text-black'}`}>
                {isMobile ? '📷 Take ID Photo' : 'Take ID Photo'}
              </h3>
              <button
                onClick={stopCamera}
                disabled={isUploadingPhoto}
                className={`${isMobile ? 'p-3 bg-white/20 hover:bg-white/30 active:bg-white/40' : 'p-2 hover:bg-gray-100 active:bg-gray-200'} rounded-full transition-colors touch-manipulation disabled:opacity-50`}
                aria-label="Close camera"
              >
                <X className={`h-6 w-6 ${isMobile ? 'text-white' : 'text-gray-600'}`} />
              </button>
            </div>
            
            {/* Camera Preview - Mobile Optimized */}
            <div className={`relative flex-1 bg-black flex items-center justify-center ${isMobile ? 'h-[calc(100vh-180px)]' : 'min-h-[300px] sm:min-h-[400px]'}`}>
              {!capturedImage ? (
                <>
                  <video
                    ref={(el) => {
                      setCameraVideoRef(el);
                      if (el && cameraStream) {
                        el.srcObject = cameraStream;
                        el.play().catch(err => console.error('Video play error:', err));
                      }
                    }}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                    style={{ 
                      maxHeight: isMobile ? '100%' : '80vh',
                      transform: isMobile ? 'scaleX(-1)' : 'none'
                    }}
                  />
                  
                  {/* Capture Button - Mobile Optimized */}
                  <div className={`absolute ${isMobile ? 'bottom-6' : 'bottom-4 sm:bottom-8'} left-1/2 transform -translate-x-1/2 z-10`}>
                    <button
                      onClick={capturePhoto}
                      className={`${isMobile ? 'w-20 h-20 border-[5px]' : 'w-16 h-16 sm:w-20 sm:h-20 border-4'} bg-white rounded-full border-gray-300 flex items-center justify-center hover:scale-110 active:scale-90 transition-transform touch-manipulation shadow-2xl`}
                      aria-label="Capture photo"
                    >
                      <div className={`${isMobile ? 'w-14 h-14 border-[3px]' : 'w-12 h-12 sm:w-14 sm:h-14 border-2'} bg-white rounded-full border-gray-400`}></div>
                    </button>
                  </div>
                  
                  {/* Instructions Overlay - Mobile Optimized */}
                  {isMobile && (
                    <div className="absolute top-6 left-4 right-4 bg-gradient-to-r from-black/80 via-black/70 to-black/80 backdrop-blur-sm text-white text-sm px-4 py-3 rounded-xl border border-white/20">
                      <p className="text-center font-medium">📄 Position your ID clearly in the frame</p>
                      <p className="text-center text-xs mt-1 text-white/80">Make sure all text is visible and readable</p>
                    </div>
                  )}
                </>
              ) : (
                <div className="relative w-full h-full flex items-center justify-center">
                  <img loading="lazy" decoding="async" src={capturedImage}
                    alt="Captured ID"
                    className="max-w-full max-h-full object-contain"
                    style={{ maxHeight: isMobile ? '100%' : '80vh' }}
                  />
                  
                  {/* Upload Progress - Mobile Optimized */}
                  {isUploadingPhoto && (
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center">
                      <div className="animate-spin rounded-full h-16 w-16 border-4 border-white border-t-transparent mb-4"></div>
                      <p className="text-white text-base font-semibold">Uploading photo...</p>
                      <p className="text-white/70 text-sm mt-1">Please wait</p>
                    </div>
                  )}
                  
                  {/* Action Buttons - Mobile Optimized */}
                  {!isUploadingPhoto && (
                    <div className={`absolute ${isMobile ? 'bottom-6 left-4 right-4' : 'bottom-4 sm:bottom-8 left-1/2 transform -translate-x-1/2'} flex ${isMobile ? 'flex-col gap-3' : 'flex-col sm:flex-row gap-3 sm:gap-4'} ${isMobile ? 'w-auto' : 'w-full sm:w-auto'} ${isMobile ? '' : 'px-4 sm:px-0'}`}>
                      <button
                        onClick={() => {
                          setCapturedImage(null);
                          if (cameraVideoRef && cameraStream) {
                            cameraVideoRef.srcObject = cameraStream;
                            cameraVideoRef.play().catch(err => console.error('Video play error:', err));
                          }
                        }}
                        className={`${isMobile ? 'w-full h-14 text-base font-semibold' : 'w-full sm:w-auto px-6 py-3 text-sm sm:text-base'} bg-gray-700/90 backdrop-blur-sm text-white rounded-xl hover:bg-gray-800 active:bg-gray-900 transition-colors font-medium touch-manipulation shadow-lg border border-white/10`}
                      >
                        🔄 Retake
                      </button>
                      <button
                        onClick={useCapturedPhoto}
                        className={`${isMobile ? 'w-full h-14 text-base font-semibold' : 'w-full sm:w-auto px-6 py-3 text-sm sm:text-base'} bg-blue-600 text-white rounded-xl hover:bg-blue-700 active:bg-blue-800 transition-colors font-medium touch-manipulation shadow-lg`}
                      >
                        ✅ Use Photo
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
            
            {/* Instructions Footer - Mobile Optimized */}
            <div className={`${isMobile ? 'p-4 bg-black/80 backdrop-blur-sm border-t border-white/10' : 'p-3 sm:p-4 bg-gray-50 border-t'}`}>
              <p className={`${isMobile ? 'text-sm text-white/90' : 'text-xs sm:text-sm text-gray-600'} text-center font-medium`}>
                {isUploadingPhoto 
                  ? "⏳ Uploading your photo, please wait..."
                  : !capturedImage 
                    ? (isMobile 
                        ? "👆 Tap the white button below to capture your ID"
                        : "Position your ID document clearly in the frame and click the capture button")
                    : (isMobile
                        ? "👀 Review your photo. Tap 'Use Photo' to upload, or 'Retake' to try again."
                        : "Review your photo. Click 'Use Photo' to upload, or 'Retake' to try again.")
                }
              </p>
            </div>
          </div>
        </div>
      )}

    </Layout>
  );
};

export default Profile;

