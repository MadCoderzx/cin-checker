# Verification notes

## CIN and LLPIN codes

The state/UT and company-type code lists used by the checker are the lists supplied in the task specification. They have not been independently checked against an MCA publication during this implementation step, and no secondary source was used as a substitute for MCA. Treat the code descriptions and historical aliases as implementation assumptions until verified against a primary MCA source.

Codes supplied as aliases are mapped to one current display name: `CG`/`CT` to Chhattisgarh, `DD`/`DN` to Dadra and Nagar Haveli and Daman and Diu, `OD`/`OR` to Odisha, `TG`/`TS` to Telangana, and `UK`/`UR`/`UT` to Uttarakhand.

## Validation scope

“Valid” means only that the identifier matches the implemented format and code rules. The checker does not query MCA records and does not verify that a company or LLP exists.
