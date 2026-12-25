# SURYA VADYAAR on WhatsApp

A Cloudflare Worker that answers from the same engine as the web app. No
language model and no AI key: rahu kalam, panchangam, monthly observances,
festivals and the yuga.

## Try it on your own WhatsApp

No Meta business account or Cloudflare needed. In WhatsApp, Settings, Agents,
create an agent, then copy its key from the agent chat's Chat info, API key.
Only you can message it, and it answers only while this runs:

```zsh
read -rs "WHATSAPP_AGENT_KEY?Agent key: " && export WHATSAPP_AGENT_KEY
npm run bot:agent
```

Your name, city and read position are kept in
`~/.local/state/surya-vadyaar/agent.json`; the key is not saved. These chats are
not end-to-end encrypted.

## Change what it says

Edit `bot.yml`: salutations, greeting words, welcome, menu, shortcuts, sign-off,
default city. Then:

```bash
npm test              # names a bad entry or a shortcut that leads nowhere
npm run bot:chat      # try it in the terminal
npm run bot:deploy
```

## Set it up once

1. **Meta**: at developers.facebook.com create a *Business* app and add
   *WhatsApp*. Add a phone number that is not already on WhatsApp (the free test
   number reaches up to five numbers you list).
2. **Token**: in Business settings create a system user and a permanent token
   with `whatsapp_business_messaging`. The token on the API Setup page expires
   within a day.
3. **Vault**: create `worker/secrets/suryavadyaar.secrets.csv` in the `vault`
   repo with these keys, then `npx wrangler deploy` there:

   | Key | Value |
   |---|---|
   | `WHATSAPP_TOKEN` | the permanent token |
   | `WHATSAPP_APP_SECRET` | App settings, Basic, App secret |
   | `WHATSAPP_VERIFY_TOKEN` | any long random string you choose |
   | `WHATSAPP_ALLOWED_NUMBERS` | optional: numbers with country code, space separated; absent means anyone |

4. **Deploy**, from this repo, signed in to the `info.claritypath` account:

   ```bash
   npx wrangler whoami
   npm run bot:deploy
   ```

   Then give the bot its own vault token, which can read only its context. Run
   these in the `vault` folder; the token is never shown:

   ```bash
   edgevault token add surya-vadyaar --contexts suryavadyaar \
     | npx wrangler secret put VAULT_TOKEN -c ../surya-vadyaar/bot/wrangler.toml
   npx wrangler secret put VAULT_APP_TOKENS < tokens.json
   ```

5. **Webhook**: in the Meta app, WhatsApp, Configuration, set the Callback URL
   to the Worker's address and the Verify token to the same string, then
   subscribe to `messages`.
6. **Logo and name**: in WhatsApp Manager, on the number's profile, upload
   `public/brand/icon-512.png`, set the display name **SURYA VADYAAR** and the
   website `https://claritypath.us/surya-vadyaar/`.

## Good to know

- Workers **Paid** plan needed: finding the next festival or Amavasai takes a
  few hundred milliseconds of CPU, over the free plan's limit.
- Kept per person: the name and city they set, under a keyed hash of their
  number. `forget` erases it. Message text is not stored.
