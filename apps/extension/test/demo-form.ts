const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function section(n: number): string {
  const days = range(1, 31)
    .map((d) => `<option value="${String(d).padStart(2, '0')}">${d}</option>`)
    .join('');
  const months = MONTHS.map((m, i) => `<option value="${i + 1}">${m}</option>`).join('');
  return `
  <section data-passenger="${n}">
    <select name="ptype"><option value="">Select</option><option value="ADT">Adult</option><option value="CHD">Child</option><option value="INF">Infant</option></select>
    <select name="title"><option value="">Select</option><option>Mr</option><option>Mrs</option><option>Mstr</option></select>
    <input name="given" />
    <input name="surname" />
    <label><input type="radio" name="gender_${n}" value="M" /> Male</label>
    <label><input type="radio" name="gender_${n}" value="F" /> Female</label>
    <select name="dob_day"><option value="">Day</option>${days}</select>
    <select name="dob_month"><option value="">Month</option>${months}</select>
    <input name="dob_year" />
    <input name="passport" />
    <input name="passport_expiry" />
    <input name="pan" />
  </section>`;
}

/** A booking page with one section per passenger and a submit button that must never be pressed. */
export function demoFormHtml(passengers = 4): string {
  return `<form id="booking" action="/should-not-submit">${range(1, passengers).map(section).join('')}<button type="submit">Book</button></form>`;
}
