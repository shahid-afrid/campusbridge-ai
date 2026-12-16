# Security reporting

The current maintenance target is the latest commit on `main`. Evidence under
`verification/` records specific test runs and their dates.

## Report a vulnerability privately

Use GitHub's **Report a vulnerability** action under the repository's Security tab:

https://github.com/shahid-afrid/campusbridge-ai/security/advisories/new

Include the affected commit, a minimal reproduction with synthetic data, expected
and observed behavior, and the likely impact. Keep credentials, OTPs, and real
student records private. The maintainer reviews reports as availability permits.

If the private reporting action is unavailable, open an issue requesting a private
contact channel and omit exploit details until that channel is established.

## Boundaries to review

Student ownership and department access are enforced by server checks and database
policies. Signed callbacks bind results to saved runs. Privileged credentials
belong in local or hosting secret stores. Reproduce findings in an isolated
environment using accounts and resources you control.
