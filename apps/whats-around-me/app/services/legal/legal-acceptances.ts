import type { Locale } from "../../i18n/messages";
import { LEGAL_VERSION } from "../../models/legal";
import type { Database } from "../database/database";
import { legalAcceptance } from "../database/schema";

/** The proof that someone accepted the terms and read the privacy page before paying: which texts, in which language, when. */
export class LegalAcceptances {
  constructor(private readonly db: Database) {}

  async record(userId: string, locale: Locale, acceptedAt: Date): Promise<void> {
    await this.db.insert(legalAcceptance).values({ userId, acceptedAt, version: LEGAL_VERSION, locale });
  }
}
