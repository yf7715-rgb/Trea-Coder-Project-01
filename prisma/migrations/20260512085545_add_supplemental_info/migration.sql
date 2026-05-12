-- CreateTable
CREATE TABLE "ReferralSupplementalInfo" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "referralId" TEXT NOT NULL,
    "requestUserId" TEXT NOT NULL,
    "responseUserId" TEXT,
    "requestContent" TEXT NOT NULL,
    "responseContent" TEXT,
    "requestedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "respondedAt" DATETIME,
    CONSTRAINT "ReferralSupplementalInfo_referralId_fkey" FOREIGN KEY ("referralId") REFERENCES "Referral" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ReferralSupplementalInfo_requestUserId_fkey" FOREIGN KEY ("requestUserId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ReferralSupplementalInfo_responseUserId_fkey" FOREIGN KEY ("responseUserId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
