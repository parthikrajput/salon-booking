# Connect WhatsApp

Until this is done, the backend only writes each message in its terminal window. Nothing is sent.

## 1. At Meta

1. Create a Meta Business account at business.facebook.com and verify the business.
2. At developers.facebook.com, create an app and add the WhatsApp product.
3. Add the salon's sending number. A number already used in the WhatsApp phone app may need to be removed from it first, so a new number is safest.
4. Add a payment method. Meta charges per message.
5. Create a permanent access token: Business settings, System users, with the permissions `whatsapp_business_messaging` and `whatsapp_business_management`. The test token on the API Setup page expires within a day.
6. Copy the **Phone number ID** from the API Setup page. It is not the phone number.

## 2. Message templates

In WhatsApp Manager, create these templates with category **Utility**. Use the exact name and wording, with `{{1}}`, `{{2}}` and so on left as they are. Add the salon's name to the wording only outside the numbered values, and keep `BE/src/lib/whatsapp.ts` the same so the log matches.

Add a language **English** (code `en`) to every template, and **Gujarati** (code `gu`) where shown. Meta asks for a sample value for each number; the lists below say what each one is.

### booking_confirmation

Values: 1 customer name, 2 services, 3 staff member, 4 date and time, 5 private booking link.

English:

```text
Hello {{1}}, your appointment is booked.
Services: {{2}}
Staff: {{3}}
Time: {{4}}
View or cancel here: {{5}}
Thank you.
```

Gujarati:

```text
નમસ્તે {{1}}, તમારી અપોઇન્ટમેન્ટ બુક થઈ ગઈ છે.
સેવાઓ: {{2}}
સ્ટાફ: {{3}}
સમય: {{4}}
જોવા કે રદ કરવા: {{5}}
આભાર.
```

### reminder_2_hours

Values: 1 customer name, 2 services, 3 staff member, 4 date and time.

English:

```text
Hello {{1}}, your appointment is in about 2 hours.
Services: {{2}}
Staff: {{3}}
Time: {{4}}
See you soon.
```

Gujarati:

```text
નમસ્તે {{1}}, તમારી અપોઇન્ટમેન્ટ લગભગ 2 કલાક પછી છે.
સેવાઓ: {{2}}
સ્ટાફ: {{3}}
સમય: {{4}}
જલ્દી મળીએ.
```

### reminder_30_minutes

Values: 1 customer name, 2 services, 3 staff member, 4 date and time.

English:

```text
Hello {{1}}, your appointment is in about 30 minutes.
Services: {{2}}
Staff: {{3}}
Time: {{4}}
See you soon.
```

Gujarati:

```text
નમસ્તે {{1}}, તમારી અપોઇન્ટમેન્ટ લગભગ 30 મિનિટ પછી છે.
સેવાઓ: {{2}}
સ્ટાફ: {{3}}
સમય: {{4}}
જલ્દી મળીએ.
```

### booking_cancelled

Values: 1 customer name, 2 date and time.

English:

```text
Hello {{1}}, your appointment on {{2}} has been cancelled. You can book again at any time.
```

Gujarati:

```text
નમસ્તે {{1}}, {{2}} ની તમારી અપોઇન્ટમેન્ટ રદ કરવામાં આવી છે. તમે ગમે ત્યારે ફરી બુક કરી શકો છો.
```

### owner_new_booking

Values: 1 customer name, 2 customer number, 3 services, 4 staff member, 5 date and time.

English:

```text
New booking.
Customer: {{1}} ({{2}})
Services: {{3}}
Staff: {{4}}
Time: {{5}}
See the admin panel for details.
```

### owner_booking_cancelled

Values: 1 customer name, 2 customer number, 3 services, 4 staff member, 5 date and time.

English:

```text
Booking cancelled.
Customer: {{1}} ({{2}})
Services: {{3}}
Staff: {{4}}
Time: {{5}}
See the admin panel for details.
```

## 3. In `BE/.env`

```text
WHATSAPP_TOKEN=
WHATSAPP_PHONE_NUMBER_ID=
WHATSAPP_API_VERSION=v25.0
OWNER_WHATSAPP=
```

- Keep the token secret. Do not paste it in chat or commit it.
- Use the API version shown on Meta's API Setup page if it differs.
- `OWNER_WHATSAPP` is the number that gets booking alerts. It must not be the sending number.
- `FE_ORIGIN` must be the live website address, or the booking link will not open on a customer's phone.

Restart the backend after changing these.

## 4. Check

Book an appointment with your own number a little over 2 hours ahead. You should get the confirmation at once and the two reminders later. Messages that cannot be delivered after 4 tries are listed on the admin dashboard with Meta's reason. A message Meta accepts but cannot deliver to the phone is not detected.
