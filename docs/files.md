# Files API for TypeScript and JavaScript

[All docs](README.md) · [API reference](https://api.virev.ai/docs) · [README](../README.md)

Delete the files your calls saved to your workspace.

Install it with `npm install @virev/sdk` and set `VIREV_API_KEY` to your key from https://api.virev.ai/dashboard/keys.

```ts
import { Virev } from '@virev/sdk';

const client = new Virev(); // reads VIREV_API_KEY
```

## Endpoints

`client.request` calls each of these with the same key, retries and errors, and returns the JSON answer.

| Endpoint                | What it reads      | Use it to                             | Price                         |
| ----------------------- | ------------------ | ------------------------------------- | ----------------------------- |
| `POST /v2/files/delete` | Delete saved files | Delete saved files you no longer need | No charge for the call itself |

```ts
const data = await client.request('POST', '/v2/files/delete', { ids: ['950130721341877554', '2476309604848553467'] });
```
