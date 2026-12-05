# SmartTravel follow-up fixes — 2026-10-23

- Planner start/destination inputs now populate popular clickable suggestions on focus/click and still query OpenStreetMap Nominatim for worldwide typed search.
- After a transport booking, the user is routed to hotel selection with the destination carried forward. The hotel page clearly requires the user to choose/confirm and does not auto-book.
- Because the built-in hotel data is Goa-only, the hotel page now refuses to mislabel those demo listings as hotels in another destination.
- Group Split expense cards now show each participant's calculated share for equal, custom-amount, and percentage splits.
- Transport expenses are saved to local storage for visibility, with a duplicate-ID guard.

Limitations: These are demo listings, not live flight/train/bus or hotel inventory. Actual reservations require provider integration and user confirmation. Run-time testing against your MongoDB/backend is still required.
