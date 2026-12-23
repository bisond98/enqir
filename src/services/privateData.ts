import { auth, db, functionsBaseUrl } from '@/firebase';
import { doc, getDoc, type DocumentData } from 'firebase/firestore';

export type PrivateContactKind = 'enquiry' | 'listing' | 'sellerSubmission' | 'user';
export type PrivateContactField = 'mobileNumber' | 'phoneNumber' | 'userEmail' | 'sellerEmail';

/** POST to an authenticated backend endpoint with the caller's Firebase ID token. */
export async function authedPost<T = any>(
  path: string,
  body: Record<string, unknown> = {},
  options: { forceRefreshToken?: boolean } = {},
): Promise<T> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('You must be signed in to do this.');
  }
  const token = await currentUser.getIdToken(options.forceRefreshToken === true);
  const response = await fetch(`${functionsBaseUrl}/${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  });
  const text = await response.text().catch(() => '');
  let data: any = {};
  if (text) {
    try { data = JSON.parse(text); } catch { data = {}; }
  }
  if (!response.ok) {
    const error: any = new Error(data?.error || data?.details || `Request failed (${response.status})`);
    if (typeof data?.code === 'string') error.code = data.code;
    throw error;
  }
  return data as T;
}

/** Read a single private subdocument. Returns null on missing doc or permission error. */
export async function readPrivateDoc(
  collectionName: string,
  docId: string,
  privateDocId: string,
): Promise<DocumentData | null> {
  try {
    const snap = await getDoc(doc(db, collectionName, docId, 'private', privateDocId));
    return snap.exists() ? snap.data() : null;
  } catch {
    return null;
  }
}

export const getPrivateProfile = (uid: string) => readPrivateDoc('userProfiles', uid, 'profile');
export const getUserPrivateContact = (uid: string) => readPrivateDoc('users', uid, 'contact');
export const getEnquiryPrivateContact = (enquiryId: string) => readPrivateDoc('enquiries', enquiryId, 'contact');
export const getListingPrivateContact = (listingId: string) => readPrivateDoc('sell_listings', listingId, 'contact');
export const getSellerSubmissionPrivate = (submissionId: string) => readPrivateDoc('sellerSubmissions', submissionId, 'identity');

/** Fetch a cross-user private contact value through the authorized backend helper. */
export async function fetchPrivateContact(
  kind: PrivateContactKind,
  id: string,
  field: PrivateContactField,
  contextId?: string,
): Promise<string | null> {
  try {
    const data = await authedPost<{ value?: unknown }>('getPrivateContact', {
      kind, id, field, ...(contextId ? { contextId } : {}),
    });
    const value = data?.value;
    return value === null || value === undefined ? null : String(value);
  } catch {
    return null;
  }
}

/** Ask the authenticated backend to delete this account's data and Auth user. */
export async function deleteAccountOnServer(): Promise<{ success: boolean; retained?: string[]; warnings?: string[] }> {
  // Force a fresh token so the server receives the auth_time written by re-authentication.
  return authedPost('deleteUserAccount', {}, { forceRefreshToken: true });
}
