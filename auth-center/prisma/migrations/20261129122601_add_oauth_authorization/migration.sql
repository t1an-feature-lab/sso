-- CreateTable
CREATE TABLE "authorization_requests" (
    "id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "browser_hash" CHAR(64) NOT NULL,
    "session_hash" CHAR(64),
    "redirect_uri" TEXT NOT NULL,
    "scopes" TEXT[],
    "state" TEXT,
    "nonce" TEXT,
    "code_challenge" CHAR(43) NOT NULL,
    "prompts" TEXT[],
    "expires_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "authorization_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "authorization_codes" (
    "code_hash" CHAR(64) NOT NULL,
    "authorization_id" UUID NOT NULL,
    "redirect_uri" TEXT NOT NULL,
    "scopes" TEXT[],
    "nonce" TEXT,
    "code_challenge" CHAR(43) NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "used_at" TIMESTAMPTZ(3),

    CONSTRAINT "authorization_codes_pkey" PRIMARY KEY ("code_hash")
);

-- CreateIndex
CREATE INDEX "authorization_requests_application_id_idx" ON "authorization_requests"("application_id");

-- CreateIndex
CREATE INDEX "authorization_requests_expires_at_idx" ON "authorization_requests"("expires_at");

-- CreateIndex
CREATE INDEX "authorization_codes_authorization_id_idx" ON "authorization_codes"("authorization_id");

-- CreateIndex
CREATE INDEX "authorization_codes_expires_at_idx" ON "authorization_codes"("expires_at");

-- AddForeignKey
ALTER TABLE "authorization_requests" ADD CONSTRAINT "authorization_requests_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "authorization_codes" ADD CONSTRAINT "authorization_codes_authorization_id_fkey" FOREIGN KEY ("authorization_id") REFERENCES "user_application_authorizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
