/** The papers a file can print. Kept apart so the screen does not load the PDF writer. */
export const prints = ["affidavit", "shares", "missing", "tree", "facts", "sheet"] as const;
export type Print = (typeof prints)[number];
export const printNames: Record<Print, [title: string, what: string]> = {
  affidavit: ["Affidavit of heirship, draft", "The family's story in the words someone will swear to, with lines for the signer, two witnesses and a notary."],
  shares: ["Table of shares", "Who holds what, how each share came down, and the law behind every step."],
  missing: ["List of missing proofs", "What to order or ask for, with the largest share first."],
  tree: ["Family tree", "Everyone on one chart, with the share each person holds."],
  facts: ["Facts for Virginia's real estate affidavit", "What Va. Code 64.2-510 asks for, with the addresses left for you to write in."],
  sheet: ["Spreadsheet of shares", "A CSV file for your closing software or a deed."],
};
