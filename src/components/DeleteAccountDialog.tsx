import { useState, useEffect, useRef } from 'react';
import { Trash2, AlertTriangle, Shield } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';

type DeleteMethod = 'password' | 'google' | 'phone';

const detectDeleteMethod = (user: { email?: string | null; phoneNumber?: string | null; providerData?: { providerId: string }[] } | null): DeleteMethod => {
  const providerIds = user?.providerData?.map((provider) => provider.providerId) || [];
  if (providerIds.includes('password') && user?.email) return 'password';
  if (providerIds.includes('google.com')) return 'google';
  if (providerIds.includes('phone') || user?.phoneNumber) return 'phone';
  if (user?.email) return 'password';
  return 'google';
};

interface DeleteAccountDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (password?: string) => Promise<{ error: any | null }>;
  userName?: string;
}

export const DeleteAccountDialog = ({ isOpen, onClose, onConfirm, userName }: DeleteAccountDialogProps) => {
  const {
    user,
    verifyPassword,
    verifyGoogleForDelete,
    sendDeletePhoneOTP,
    verifyDeletePhoneOTP,
    resetDeletePhoneReauth,
  } = useAuth();
  const [method, setMethod] = useState<DeleteMethod>('password');
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [confirmationText, setConfirmationText] = useState('');
  const [password, setPassword] = useState('');
  const [phoneCode, setPhoneCode] = useState('');
  const [phoneCodeSent, setPhoneCodeSent] = useState(false);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isVerified, setIsVerified] = useState(false);
  const [verificationError, setVerificationError] = useState<string | null>(null);
  const verifyingRef = useRef(false);

  // Reset form when dialog opens/closes and choose the account's sign-in method.
  useEffect(() => {
    if (isOpen) {
      setMethod(detectDeleteMethod(user));
    }
    if (!isOpen) {
      resetDeletePhoneReauth();
    }
    setConfirmationText('');
    setPassword('');
    setPhoneCode('');
    setPhoneCodeSent(false);
    setIsConfirmed(false);
    setIsLoading(false);
    setIsVerified(false);
    setVerificationError(null);
    setIsVerifying(false);
    verifyingRef.current = false;
    // resetDeletePhoneReauth is stable enough for this open/close reset.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, user?.uid]);

  // Verify password when both password and DELETE are entered.
  useEffect(() => {
    if (method !== 'password') {
      setIsVerifying(false);
      verifyingRef.current = false;
      return;
    }
    if (!password.trim() || !isConfirmed) {
      setIsVerified(false);
      setVerificationError(null);
      setIsVerifying(false);
      verifyingRef.current = false;
      return;
    }

    if (verifyingRef.current) return;

    let isCancelled = false;
    const checkPassword = async () => {
      verifyingRef.current = true;
      setIsVerifying(true);
      setVerificationError(null);
      try {
        const result = await verifyPassword(password);
        if (!isCancelled) {
          setIsVerifying(false);
          setIsVerified(result.isValid);
          verifyingRef.current = false;
          setVerificationError(result.isValid ? null : (result.error || 'Password verification failed'));
        }
      } catch {
        if (!isCancelled) {
          setIsVerifying(false);
          setIsVerified(false);
          verifyingRef.current = false;
          setVerificationError('Password verification failed');
        }
      }
    };

    const timer = setTimeout(checkPassword, 500);
    return () => {
      isCancelled = true;
      verifyingRef.current = false;
      clearTimeout(timer);
    };
  }, [password, isConfirmed, method, verifyPassword]);

  const handleGoogleVerify = async () => {
    setIsVerifying(true);
    setVerificationError(null);
    const result = await verifyGoogleForDelete();
    setIsVerifying(false);
    setIsVerified(result.isValid);
    setVerificationError(result.isValid ? null : (result.error || 'Google verification failed.'));
  };

  const handleSendPhoneCode = async () => {
    setIsVerifying(true);
    setVerificationError(null);
    const result = await sendDeletePhoneOTP();
    setIsVerifying(false);
    if (result.error) {
      setVerificationError(result.error);
      return;
    }
    setPhoneCode('');
    setPhoneCodeSent(true);
    setIsVerified(false);
  };

  const handleVerifyPhoneCode = async () => {
    if (!phoneCode.trim()) return;
    setIsVerifying(true);
    setVerificationError(null);
    const result = await verifyDeletePhoneOTP(phoneCode);
    setIsVerifying(false);
    setIsVerified(result.isValid);
    setVerificationError(result.isValid ? null : (result.error || 'Phone verification failed.'));
  };

  const handleConfirm = async () => {
    if (!isConfirmed || !isVerified) return;

    setIsLoading(true);
    const result = await onConfirm();
    setIsLoading(false);

    // Only close if deletion was successful (no error)
    if (!result?.error) {
      resetDeletePhoneReauth();
      setPassword('');
      setPhoneCode('');
      setConfirmationText('');
      setIsConfirmed(false);
      setIsVerified(false);
      setVerificationError(null);
      onClose();
    }
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setConfirmationText(value);
    // Trim and compare case-insensitively
    setIsConfirmed(value.trim().toLowerCase() === 'delete');
  };

  if (!isOpen) return null;

  const maskedPhone = user?.phoneNumber
    ? user.phoneNumber.replace(/.(?=.{4})/g, '•')
    : 'your linked phone number';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div id="delete-account-recaptcha" aria-hidden="true" />
      <Card className="w-80 sm:w-96 mx-4 max-h-[90vh] overflow-y-auto">
        <CardHeader className="text-center pb-4">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-3">
            <Trash2 className="h-6 w-6 text-[#800020]" />
          </div>
          <CardTitle className="text-lg sm:text-xl text-slate-900">
            Delete Account
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="text-center">
            <p className="text-sm sm:text-base text-slate-600 mb-4">
              Are you sure you want to permanently delete your account{userName ? `, ${userName}` : ''}?
            </p>
          </div>

          <div className="bg-red-50 border border-red-200 rounded-lg p-3 space-y-2">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 text-[#800020] mt-0.5 flex-shrink-0" />
              <div className="text-xs sm:text-sm text-red-800">
                <p className="font-semibold mb-1">This action cannot be undone!</p>
                <ul className="space-y-1 text-xs">
                  <li>• All your enquiries will be deleted</li>
                  <li>• All your responses will be deleted</li>
                  <li>• Your profile data will be removed</li>
                  <li>• You will be signed out immediately</li>
                </ul>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmation" className="text-sm font-medium">
              Type <span className="font-bold text-[#800020]">DELETE</span> to confirm:
            </Label>
            <Input
              id="confirmation"
              value={confirmationText}
              onChange={handleTextChange}
              placeholder="Type DELETE here"
              className={`text-sm ${isConfirmed ? 'border-green-500 focus:border-green-500' : ''}`}
              disabled={isLoading}
            />
            {confirmationText && !isConfirmed && (
              <p className="text-xs text-red-600">
                Please type exactly "DELETE" (case-insensitive)
              </p>
            )}
            {isConfirmed && (
              <p className="text-xs text-green-600 font-medium">
                ✓ Confirmation text matches
              </p>
            )}
          </div>

          {method === 'password' && (
            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium">
                Enter your password to confirm:
              </Label>
              <Input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={`text-sm ${
                  isVerified ? 'border-green-500 focus:border-green-500' :
                  verificationError ? 'border-[#800020] focus:border-[#800020]' : ''
                }`}
                disabled={isLoading || isVerifying}
                autoComplete="current-password"
              />
              {isVerifying && (
                <p className="text-xs text-gray-600">Verifying password...</p>
              )}
              {verificationError && !isVerifying && (
                <p className="text-xs text-red-600">{verificationError}</p>
              )}
              {isVerified && !isVerifying && (
                <p className="text-xs text-green-600 font-medium">✓ Password verified</p>
              )}
            </div>
          )}

          {method === 'google' && (
            <div className="space-y-2">
              <Label className="text-sm font-medium">
                Confirm with your Google account:
              </Label>
              <Button
                type="button"
                variant="outline"
                onClick={handleGoogleVerify}
                disabled={isLoading || isVerifying || isVerified}
                className="w-full"
              >
                {isVerifying ? 'Verifying with Google...' : isVerified ? 'Google verified' : 'Verify with Google'}
              </Button>
              {verificationError && (
                <p className="text-xs text-red-600">{verificationError}</p>
              )}
              {isVerified && (
                <p className="text-xs text-green-600 font-medium">✓ Google account verified</p>
              )}
            </div>
          )}

          {method === 'phone' && (
            <div className="space-y-2">
              <Label htmlFor="delete-phone-code" className="text-sm font-medium">
                Confirm with a code sent to {maskedPhone}:
              </Label>
              {!phoneCodeSent ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSendPhoneCode}
                  disabled={isLoading || isVerifying || !user?.phoneNumber}
                  className="w-full"
                >
                  {isVerifying ? 'Sending code...' : 'Send code'}
                </Button>
              ) : (
                <div className="flex gap-2">
                  <Input
                    id="delete-phone-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    value={phoneCode}
                    onChange={(e) => setPhoneCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="6-digit code"
                    className="text-sm"
                    disabled={isLoading || isVerifying || isVerified}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleVerifyPhoneCode}
                    disabled={isLoading || isVerifying || isVerified || phoneCode.length < 6}
                  >
                    {isVerifying ? 'Checking...' : 'Verify'}
                  </Button>
                </div>
              )}
              {verificationError && (
                <p className="text-xs text-red-600">{verificationError}</p>
              )}
              {isVerified && (
                <p className="text-xs text-green-600 font-medium">✓ Phone number verified</p>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-2 sm:gap-3 pt-2">
            <Button
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirm}
              disabled={!isConfirmed || !isVerified || isLoading || isVerifying}
              className="flex-1"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              {isLoading ? 'Deleting...' : 'Delete Account'}
            </Button>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 pt-2">
            <Shield className="h-3 w-3" />
            <span>Your data will be permanently removed from our servers</span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
