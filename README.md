
# Nord Pool — Hourly Prices (Latvia)

A simple app to view and monitor Nord Pool electricity prices. Use it to spot cheap hours, set price alerts, and glance at price trends for today and tomorrow.

## 🧭 Features

- Clean two-column price list (Today & Tomorrow) with easy-to-scan hour rows
- Interactive 24-hour price chart with current-hour highlight
- VAT toggle (No VAT / 21% VAT) to preview final prices including tax
- Resolution toggle (15m / 1h) for finer or coarser data
- Price threshold notifications (reduction / increase) with configurable lead time

<img src="img/optimized/1h_main_screen.jpg" width="50%" alt="Main screen" />

## ⚡ Smart EV charging (showcase)

The same price data can drive EV charging: a small home server pauses the car while the 15-minute price is above your threshold and resumes it when it is cheap. Demo with real LV prices (18–19 Dec 2026) and a real overnight session.

<table border="0" style="width:100%; border-collapse:collapse; border:0;">
	<tr>
		<td style="width:33%; text-align:center; padding:6px; vertical-align:top;">
			<img src="img/optimized/ev_01_prices_chart.jpg" style="width:100%; height:auto; border-radius:8px;" alt="Prices and chart" />
			<div style="margin-top:6px; font-weight:600;">Prices &amp; chart</div>
		</td>
		<td style="width:33%; text-align:center; padding:6px; vertical-align:top;">
			<img src="img/optimized/ev_02_smart_charging_setup.jpg" style="width:100%; height:auto; border-radius:8px;" alt="Smart Charging setup" />
			<div style="margin-top:6px; font-weight:600;">Smart Charging: threshold 0.11 €/kWh</div>
		</td>
		<td style="width:33%; text-align:center; padding:6px; vertical-align:top;">
			<img src="img/optimized/ev_03_smart_charging_result.jpg" style="width:100%; height:auto; border-radius:8px;" alt="Smart Charging result" />
			<div style="margin-top:6px; font-weight:600;">Result: 28.4 kWh for 3.07 €, saved 0.20 €</div>
		</td>
	</tr>
</table>

## Where the prices come from

Nord Pool day-ahead prices for the Latvian (LV) area, in 15-minute slots, as EUR/kWh without VAT (the app adds 21% VAT when the VAT toggle is on).

1. [nordpool.didnt.work](https://nordpool.didnt.work) CSV files (15 min and 1 h).
2. If that source fails, the [Elering](https://dashboard.elering.ee) public API (the Estonian grid operator republishes the same Nord Pool prices).
3. The home server uses the [ENTSO-E Transparency Platform](https://transparency.entsoe.eu) API first, then the two above.

All three give identical prices (checked slot by slot in December 2026). The About screen shows the sources. Nord Pool's own website data is not used, because its terms forbid automated use.

## Quick overview

- Clean two-column price list (Today & Tomorrow) with easy-to-scan hour rows.
- Interactive price chart showing the 24-hour trend.
- Toggles for VAT and data resolution (15 minutes or 1 hour) for quick comparisons.
- Set price alerts (reduction or increase) and receive notifications when thresholds are reached.

## Main controls

- 15m / 1h — Switch between 15-minute and 1-hour data resolution. Use 15m for finer detail (more rows), 1h for a simpler view.
- No VAT / 21% VAT — Toggle to show prices without tax or including 21% VAT. This changes the displayed values so you can plan with tax included.
- Bell icon — Tap any row's bell to configure notifications for that hour.

## How to use notifications

1. Tap the bell icon on any hour in the list (or the top bell) to open the notification dialog.
2. Choose "Price Reduction" to be notified when the price drops below a threshold, or "Price Increase" for when it rises above a threshold.
3. Enter the threshold price and set how far in advance you'd like the notification.
4. Save. The app schedules the alert and will notify you even if the app is in the background.

<img src="img/optimized/notification.jpg" width="50%" alt="Notification dialog" />

## Tips

- If you plan to run appliances at the cheapest times, enable VAT to see the final price you'll pay.
- Use 15m resolution when you want to capture shorter windows (useful for battery charging or flexible loads).
- Use the chart to compare price patterns visually before setting alerts.

## Privacy & permissions

- The app requests only essential permissions for notifications and installs (if installing an APK). It does not upload personal data to third-party servers.
- Notification permission: required to deliver scheduled alerts. Please allow it for full functionality.

## Troubleshooting

- No prices shown: check your network connection and tap refresh (pull down on the chart).
- Notifications not arriving: ensure notification permission is granted and the device's battery optimizations allow background alarms.

## Screenshots

<table border="0" style="width:100%; border-collapse:collapse; border:0;">
	<tr>
		<td style="width:50%; text-align:center; padding:8px; vertical-align:top;">
			<img src="img/optimized/15m_main_screen.jpg" style="width:100%; height:auto; border-radius:8px;" alt="15m main screen (light)" />
			<div style="margin-top:8px; font-weight:600;">Light theme</div>
		</td>
		<td style="width:50%; text-align:center; padding:8px; vertical-align:top;">
			<img src="img/optimized/1h_main_screen.jpg" style="width:100%; height:auto; border-radius:8px;" alt="1h main screen (dark)" />
			<div style="margin-top:8px; font-weight:600;">Dark theme</div>
		</td>
	</tr>
</table>

