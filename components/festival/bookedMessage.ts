/** The API's refusal when a novena Mass has intentions booked ("1 intentions are booked on this rule's Masses. Retire anyway?"). */
export const isBookedRefusal = (message: string) => /booked/i.test(message);

/** The same refusal in the words a festival needs: what continuing does, and what it leaves for the office to do. */
export function bookedMessage(apiMessage: string): string {
  const n = apiMessage.match(/(\d+)/)?.[1] ?? "சில";
  const en = n === "1" ? "1 Mass intention is" : `${n} Mass intentions are`;
  return (
    `நவநாள் திருப்பலிகளில் ${n} கருத்துகள் பதிவாகியுள்ளன. தொடர்ந்தால் திருவிழா ரத்தாகி மற்ற நாட்கள் நீக்கப்படும்; ` +
    `பதிவுகள் உள்ள திருப்பலி, நீங்கள் கருத்துகள் பக்கத்தில் அதை ரத்து செய்யும் அல்லது மாற்றும் வரை அட்டவணையில் இருக்கும். / ` +
    `${en} booked on this festival's novena Masses. If you continue, the festival is cancelled and its other days are removed, ` +
    `but a Mass that has bookings stays on the timetable until you cancel or move it under Mass intentions.`
  );
}
