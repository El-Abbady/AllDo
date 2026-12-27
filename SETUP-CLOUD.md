# Setting up your online database (about 10 minutes, free)

AllDo uses **Supabase**: a hosted database with built-in secure login. Passwords are handled by Supabase
(salted bcrypt hashes, HTTPS only). You never store or see them.

## 1. Create the project
1. Go to https://supabase.com and sign up. Choose **New project**.
2. Pick a name, a strong database password (save it somewhere safe) and the region closest to you.
3. Wait about two minutes until the project is ready.

## 2. Create the table and the privacy rules
1. Open **SQL Editor**, then **New query**.
2. Paste everything from `supabase-setup.sql` and press **Run**. It should say "Success".

## 3. Login settings
In **Authentication**:
- **Providers, Email**: keep it enabled.
  - Easiest for personal use: turn **Confirm email** off.
  - Safer if others will sign up: leave it on. People must click a link in an email before they can sign in.
- **Providers, Email, Minimum password length**: set it to 8 or more.
- Once you and your family have created your accounts, turn off **Allow new users to sign up**
  so nobody else can create one.

## 3b. Copy your project details
In **Project Settings, API** copy:
- **Project URL** (looks like `https://abcd1234.supabase.co`)
- **anon public** key

Open `app/js/config.js` and paste them:
```js
window.ALLDO_CLOUD = { url: 'https://abcd1234.supabase.co', anonKey: 'eyJ...' };
```
The anon key is meant to be public. The privacy rules from step 2 protect the data.
**Never paste the `service_role` key anywhere in the app.**

## 4. First sign in (order matters)
1. Start with the computer that already has your data. Open AllDo and choose **Create an account**.
   Your existing data is uploaded to your new account.
2. On your other computer, install the same version, choose **Sign in**, and the data appears.
   (A second computer that already has its own data takes the cloud copy. Export a backup first if you want to keep it.)

## How it behaves
- Changes are saved on the device immediately and sent to the cloud about 2 seconds later.
- Other devices pick them up within about 45 seconds, or right away when you switch back to the app.
- **Offline:** you can keep adding and ticking things. The sidebar shows "Offline". When the connection returns,
  both sides are merged (changes on two devices are combined, not overwritten).
- **Sign Out** (Data & Settings) removes this device's local copy. If there are changes not sent yet, it warns you first.
- Several people can use the same computer: each account has its own separate local copy.

## Not included yet
- "Forgot password" email (needs a small web page for the reset link).
- End-to-end encryption (data is encrypted in transit and at rest by Supabase, but Supabase can technically read it).
