// Validation functions return translation keys (or [key, params]), not ready texts.
// The component shows them with t(error).

export function validateEmail(email) {
  if (!email) return "v.emailRequired";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "v.emailInvalid";
  return "";
}

export function validatePassword(password) {
  if (!password) return "v.passwordRequired";
  if (password.length < 8) return "v.passwordShort";
  if (!/\d/.test(password)) return "v.passwordNumber";
  if (!/[^A-Za-z0-9]/.test(password)) return "v.passwordSpecial";
  return "";
}

// values: name, speed, maxCrew, reliability (in percent)
export function validateShip(values) {
  const errors = {};
  const name = (values.name || "").trim();
  if (!name) errors.name = "v.nameRequired";
  else if (name.length < 3) errors.name = "v.nameShort";
  else if (name.length > 30) errors.name = "v.nameLong";

  const speed = Number(values.speed);
  if (!speed || speed < 1 || speed > 100) errors.speed = "v.speedRange";

  const maxCrew = Number(values.maxCrew);
  if (!Number.isInteger(maxCrew) || maxCrew < 1 || maxCrew > 20) {
    errors.maxCrew = "v.maxCrewRange";
  }

  const reliability = Number(values.reliability);
  if (!Number.isInteger(reliability) || reliability < 50 || reliability > 99) {
    errors.reliability = "v.reliabilityRange";
  }
  return errors;
}

export function validateExpedition(values, ships) {
  const errors = {};
  if (!values.name.trim()) errors.name = "v.nameRequired";
  else if (values.name.trim().length < 3) errors.name = "v.nameShort";

  if (!values.planetId) errors.planetId = "v.choosePlanet";
  if (!values.shipId) errors.shipId = "v.chooseShip";

  const crew = Number(values.crew);
  if (!crew || crew < 1) errors.crew = "v.crewMin";
  else {
    const ship = ships.find((s) => s.id === Number(values.shipId));
    if (ship && crew > ship.maxCrew) {
      errors.crew = ["v.crewMax", { name: ship.name, max: ship.maxCrew }];
    }
  }
  return errors;
}
