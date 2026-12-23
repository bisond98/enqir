import {
  collection,
  doc,
  serverTimestamp,
  writeBatch,
} from "firebase/firestore";
import { auth, db } from "@/firebase";

const ENQUIRY_PRIVATE_CONTACT_FIELDS = ["userEmail", "mobileNumber", "phone", "phoneNumber", "email"] as const;
const ENQUIRY_PRIVATE_IDENTITY_FIELDS = [
  "idFrontImage", "idBackImage", "frontImageUrl", "backImageUrl",
  "frontImagePublicId", "backImagePublicId",
  "idFrontImagePublicId", "idBackImagePublicId",
  "govIdType", "govIdNumber", "govIdUrl", "govIdPublicId", "govIdFileName",
  "idType", "idNumber", "governmentId", "governmentIdFront", "governmentIdBack",
  "governmentIdFrontPublicId", "governmentIdBackPublicId",
] as const;

interface PreparedEnquiryData {
  publicData: Record<string, unknown>;
  privateContact: Record<string, unknown> | null;
}

/** Strip buyer contact and ID fields from the public enquiry document. */
function prepareEnquiryData(enquiryData: Record<string, unknown>): PreparedEnquiryData {
  const publicData: Record<string, unknown> = { ...enquiryData };
  const privateContact: Record<string, unknown> = {};

  const userEmail = enquiryData.userEmail;
  if (typeof userEmail === "string" && userEmail.trim()) {
    privateContact.userEmail = userEmail.trim();
  }
  const mobileNumber = enquiryData.mobileNumber;
  if (typeof mobileNumber === "string" && mobileNumber.trim()) {
    privateContact.mobileNumber = mobileNumber.trim();
  }
  const phoneLike = enquiryData.phoneNumber ?? enquiryData.phone;
  if (typeof phoneLike === "string" && phoneLike.trim() && !privateContact.mobileNumber) {
    privateContact.mobileNumber = phoneLike.trim();
  }
  const emailLike = enquiryData.email;
  if (typeof emailLike === "string" && emailLike.trim() && !privateContact.userEmail) {
    privateContact.userEmail = emailLike.trim();
  }

  for (const key of ENQUIRY_PRIVATE_CONTACT_FIELDS) {
    delete publicData[key];
  }
  for (const key of ENQUIRY_PRIVATE_IDENTITY_FIELDS) {
    const value = enquiryData[key];
    if (typeof value === "string") {
      if (value.trim()) privateContact[key] = value.trim();
    } else if (value !== undefined && value !== null) {
      privateContact[key] = value;
    }
    delete publicData[key];
  }

  return {
    publicData,
    privateContact: Object.keys(privateContact).length > 0 ? privateContact : null,
  };
}

/** Create an enquiry and keep its contact and ID fields in enquiries/{id}/private/contact. */
export async function createEnquiryWithPrivateContact(
  enquiryData: Record<string, unknown>,
  ownerUid: string
): Promise<string> {
  if (!ownerUid || auth.currentUser?.uid !== ownerUid) {
    throw new Error("Enquiry creation requires the signed-in user.");
  }
  if (enquiryData.userId !== ownerUid) {
    throw new Error("Enquiry userId does not match the authenticated user.");
  }

  const prepared = prepareEnquiryData(enquiryData);
  const enquiryRef = doc(collection(db, "enquiries"));
  const batch = writeBatch(db);
  batch.set(enquiryRef, prepared.publicData);
  if (prepared.privateContact) {
    batch.set(doc(db, "enquiries", enquiryRef.id, "private", "contact"), {
      ...prepared.privateContact,
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
  return enquiryRef.id;
}
