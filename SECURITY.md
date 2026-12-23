# Security and privacy

This utility is local-first and offline. It expects input from a trusted receipt source and does not verify webhook authenticity. Do not expose it as a network service without a separate security review.

Never commit private environment files or client data. Review staged files and git history before every push. A .gitignore is a safeguard, not a substitute for review. If a credential is accidentally committed, rotate or revoke it immediately, then follow the hosting service's sensitive-data removal process.

Report suspected vulnerabilities privately through GitHub's private vulnerability reporting feature, if enabled. Do not post exploitable implementation details or secrets in public issues. If private reporting is not yet enabled, request a secure reporting channel without disclosing details.

This exploratory release carries no promise of production support or security certification.
