import type { LiminetteRoom } from './liminetteRoom';
import { createCityHolidayControls } from './osCityHolidayControls';

export function createCityWeatherControls(environment: NonNullable<LiminetteRoom['environment']>, onChange: () => void, onOpen: () => void, onClose: () => void, holidays?: LiminetteRoom['holidays']) {
  const dialog = document.createElement('dialog');
  dialog.id = 'city-weather-dialog'; dialog.className = 'city-radio-dialog city-weather-dialog';
  dialog.setAttribute('aria-labelledby', 'city-weather-title');
  dialog.innerHTML = `<header><div><p>NORTH CITY / STATION 08</p><h2 id="city-weather-title">Weather station</h2></div><button type="button" class="city-radio-close" aria-label="Close weather station">×</button></header>
    <p class="city-radio-intro">Choose the season, time of day, weather and holiday.</p>
    <p id="city-weather-summary" class="city-weather-summary" role="status" aria-live="polite"></p>
    <section id="city-weather-panel" class="city-weather-fields" aria-label="Season, time of day and weather controls"></section>
    <p class="city-radio-note">Every season has all times of day and weather types. The balcony station and wall projection update together.</p>`;
  const fields = dialog.querySelector('#city-weather-panel')!;
  const holidayControl = holidays ? createCityHolidayControls(holidays, () => {}, true) : undefined;
  if (holidayControl) fields.after(holidayControl.element);
  const selectors: {select: HTMLSelectElement; key: string}[] = [];
  for (const [key, id, title, options, apply] of [
    ['season', 'season', 'Season', environment.seasonOptions, environment.setSeason],
    ['timeOfDay', 'time', 'Time of day', environment.timeOptions, environment.setTimeOfDay],
    ['mode', 'weather', 'Weather outside', environment.weatherOptions, environment.setWeather],
  ] as const) {
    if (!options || !apply) continue;
    const label = document.createElement('label'), select = document.createElement('select');
    select.id = `city-${id}-select`; label.htmlFor = select.id; label.textContent = title;
    const standard = document.createElement('optgroup'), academic = document.createElement('optgroup');
    standard.label = 'Weather'; academic.label = 'Dark Academia';
    for (const option of options) {
      const item = document.createElement('option'); item.value = option.id; item.textContent = option.label;
      (id === 'weather' ? option.id.startsWith('academic-') ? academic : standard : select).append(item);
    }
    if (id === 'weather') {select.append(standard); if (academic.childElementCount) select.append(academic);}
    select.addEventListener('change', () => {apply(select.value); refresh(); onChange();});
    fields.append(label, select); selectors.push({select, key});
  }
  function refresh() {
    const state = environment.getSnapshot();
    for (const {select, key} of selectors) select.value = String(state[key]);
    const labels = selectors.map(({select}) => (select.value.startsWith('academic-') ? 'Dark Academia / ' : '') + select.selectedOptions[0]?.textContent);
    if (holidayControl) labels.push(holidayControl.element.querySelector<HTMLSelectElement>('select')!.selectedOptions[0].textContent!.split(' · ')[0]);
    dialog.querySelector('#city-weather-summary')!.textContent = labels.join(' · ');
  }
  const unsubscribeHoliday = holidays?.subscribe(() => {refresh(); onChange();});
  dialog.querySelector('.city-radio-close')!.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', onClose); document.body.append(dialog); refresh();
  const open = () => {if (dialog.open) return; onOpen(); refresh(); dialog.showModal(); selectors[0]?.select.focus();};
  const button = document.createElement('button'); button.type = 'button'; button.id = 'city-weather-open';
  button.className = 'city-radio-open city-weather-open'; button.textContent = '☼  Weather station';
  button.setAttribute('aria-haspopup', 'dialog'); button.setAttribute('aria-controls', dialog.id); button.addEventListener('click', open);
  return {button, open, isOpen: () => dialog.open, dispose: () => {unsubscribeHoliday?.(); holidayControl?.dispose(); dialog.removeEventListener('close', onClose); dialog.remove(); button.remove();}};
}
