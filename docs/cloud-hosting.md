# Optional cloud hosting — separate from local use

## Local first
The default `npm start` uses only your computer. You do not need GCP, AWS, Azure, a database or an API key. A copy of the built folder is sufficient for another tester with Node.js to run locally.

## Hosting does not mean collecting answers
This is a static browser game plus a read-only file server. On a cloud host the media comes from your selected hosting origin, but progress and responses still stay in each browser. There is no central instructor dashboard or cross-device sync. A browser-local game can be hosted without adding Firestore.

## Configurable server
Environment settings are explicit:

| Setting | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4175` | Port to listen on |
| `SDO_HOST` | `127.0.0.1` | Loopback; `0.0.0.0` only for deliberate container/remote hosting |
| `SDO_ALLOW_REMOTE` | unset | Must be `1` to enable non-loopback binding |
| `SDO_ALLOWED_HOSTS` | unset | Comma-separated exact hostnames for remote requests; no wildcard |

Only the server uses these environment variables. Do not place cloud credentials into browser files.

## Optional container test
The Dockerfile is an example; review and pin the base-image digest for an approved release. It adds no cloud credentials and no application dependency installation. From the generated game directory:

```bash
docker build -t sdo-story1-local .
docker run --rm -p 127.0.0.1:4175:8080 -e PORT=8080 -e SDO_HOST=0.0.0.0 -e SDO_ALLOW_REMOTE=1 -e SDO_ALLOWED_HOSTS=127.0.0.1,localhost sdo-story1-local
```

This maps the container only to the host computer's loopback address. Stop with Control+C. Building the container requires access to the selected base-image registry; playing the already built local game does not.

## Example cloud deployment process
Create a separate test project/service, build the reviewed container for the platform, configure port/binding settings, and set `SDO_ALLOWED_HOSTS` to the actual service/custom hostname. Put HTTPS and access control at the platform/ingress layer. Keep the service private for reviewer testing. Do not copy the production project's credentials, service account, access codes, Firestore rules or dataset.

For Google Cloud Run, the ingress container must listen on `0.0.0.0` and its supplied `PORT`; the platform terminates TLS. Enable the explicit remote settings above only for that separate deployment. Obtain the service hostname from your own environment. No project identifier or automatic deployment command is preconfigured here.

AWS/Azure/container hosts can use the same static server contract. Static object hosting is also possible for `public/`, but requires a deliberately configured site root, MIME types, HTTPS and security headers. Do not assume uploading files configures those policies.

## Adding central results later
Treat this as a new development/security task: authenticated participant identity, consent, per-user authorization, server-side quiz grading and survey schema validation, anti-replay/rate controls, storage retention/deletion, logs, tests and secret management. Change CSP only to the deliberately approved API origin. The current package contains no dormant production connector to enable.

Official references: [Cloud Run container contract](https://docs.cloud.google.com/run/docs/container-contract), [Node HTTP server](https://nodejs.org/api/http.html), [CSP connect-src](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/connect-src), [CSP media-src](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/media-src).
