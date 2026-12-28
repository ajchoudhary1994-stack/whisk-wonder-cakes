# v19: housekeeping
- sitemap.xml now lists /terms.
- AUDIT.md and SECURITY.md updated: removed the reference to a missing audit file, corrected test counts (41 backend, 13 site).
- No code changes from v18.

## Still to do by the owner (cannot be done in the zip)
- Paste the Turnstile Site Key in site/index.html (data-sitekey) and set TURNSTILE_SECRET in Cloudflare.
- Use a business UPI ID in site/js/site-2.js (UPI_ID) if the current one is personal.
- Confirm the licence of site/js/avatar-web.js (third-party avatar library) allows commercial use.

## v20 update
- Turnstile Site Key added in site/index.html. TURNSTILE_SECRET must still be set in Cloudflare (never in the repo).

## v24: cake mascot with Himachal dress-up
- Wonder is a cake seen from slightly above, with 3 candles (flames flicker and blink, go out while he sleeps), a gaddi topi on the left of the top, and a new flavour every 7 seconds (8 flavours).
- Dress-up follows the calendar for Himachal Pradesh. Festivals: New Year, Christmas, Lohri, Makar Sankranti and Maghi, Himachal Statehood Day (25 Jan), Republic Day, Losar, Valentine's, Maha Shivratri, Eid, Holi, Chaitra and Sharad Navratri, Baisakhi, Himachal Day (15 Apr), Mother's Day, Independence Day, Raksha Bandhan, Janmashtami, Ganesh Chaturthi, Sair, Dussehra, Kullu Dussehra, Karwa Chauth, Diwali, Guru Nanak Jayanti, Children's Day. Seasons: winter (scarf, snow), spring (blossom), summer (sunglasses), monsoon (rain), autumn (leaves).
- Each festival has its own greeting. It is said first on the first visit of a session, and then now and then among the normal lines.
- Birthday mode (party hat, balloons, confetti, "Happy Birthday <name>!") switches on when the plan form occasion is Birthday, or the cake message or name mentions birthday. It switches off when that is removed, and the order-confirmed line mentions the birthday.
- IMPORTANT, every year: lunar festival dates (Diwali, Holi, Dussehra, Navratri, Karwa Chauth, Raksha Bandhan, Janmashtami, Ganesh Chaturthi, Eid, Shivratri, Losar, Guru Nanak Jayanti) are listed for 2027 only, in FEST at the top of site/js/avatar-lite.js. Add next year's dates each year (the format is shown there). Fixed-date festivals repeat every year by themselves. For years without dates the seasonal look shows.
- Dates came from several public 2027 calendars; Eid can move by a day with the moon. Check them once more before each festival.
- Try a date: add ?wdate=2027-10-29 to the site address. Try a look: ?wtheme=diwali.
- Renderer is original code (avatar-lite.js). Third-party avatar-web.js and wonder.avatar.json are gone.
