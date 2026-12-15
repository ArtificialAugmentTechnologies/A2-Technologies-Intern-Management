// Company domains, stored as their code in users.internshipDomain
// (the database CHECK constraint allows only these codes).
// The frontend list with names is in frontend/src/components/internOptions.ts.
const DOMAIN_CODES = ["DA", "DE", "PP", "FDE"];

const isValidDomain = (code) => DOMAIN_CODES.includes(code);

module.exports = { DOMAIN_CODES, isValidDomain };
