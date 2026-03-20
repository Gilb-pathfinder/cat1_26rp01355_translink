type UserLookupClient = {
  user: {
    findUnique: (args: any) => Promise<{ id: string } | null>;
  };
};

const REFERRAL_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const REFERRAL_LENGTH = 5;

const buildReferralCode = () => {
  let code = "";
  for (let index = 0; index < REFERRAL_LENGTH; index += 1) {
    code += REFERRAL_ALPHABET[Math.floor(Math.random() * REFERRAL_ALPHABET.length)];
  }
  return code;
};

export const generateUniqueReferralCode = async (db: UserLookupClient) => {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const code = buildReferralCode();
    const existing = await db.user.findUnique({
      where: { referralCode: code },
      select: { id: true }
    });

    if (!existing) {
      return code;
    }
  }

  throw new Error("REFERRAL_CODE_GENERATION_FAILED");
};
