export type Vehicle = {
  id: string;
  name: string;
  maker: string;
  type: 'car' | 'scooter' | 'bike' | 'rickshaw';
  batteryKwh: number;
  rangeKm: number;
  chargeKwAc: number | null;
  chargeKwDc: number | null;
  connector: string;
};

// The list is incomplete. Range figures may be certified, claimed, or estimated
// and are not guarantees of real-world range. Null charging power means unknown.
export const vehicles: Vehicle[] = [
  // Cars
  { id: 'tata-nexon-ev', name: 'Nexon EV', maker: 'Tata', type: 'car', batteryKwh: 40.5, rangeKm: 465, chargeKwAc: 7.2, chargeKwDc: 50, connector: 'CCS2' },
  { id: 'tata-tigor-ev', name: 'Tigor EV', maker: 'Tata', type: 'car', batteryKwh: 26, rangeKm: 315, chargeKwAc: 3.3, chargeKwDc: 50, connector: 'CCS2' },
  { id: 'tata-tiago-ev', name: 'Tiago EV', maker: 'Tata', type: 'car', batteryKwh: 24, rangeKm: 315, chargeKwAc: 3.3, chargeKwDc: 50, connector: 'CCS2' },
  { id: 'tata-punch-ev', name: 'Punch EV', maker: 'Tata', type: 'car', batteryKwh: 35, rangeKm: 421, chargeKwAc: 7.2, chargeKwDc: 60, connector: 'CCS2' },
  { id: 'tata-curry-ev', name: 'Curvv EV', maker: 'Tata', type: 'car', batteryKwh: 55, rangeKm: 585, chargeKwAc: 7.2, chargeKwDc: 70, connector: 'CCS2' },
  { id: 'mg-zs-ev', name: 'ZS EV', maker: 'MG', type: 'car', batteryKwh: 50.3, rangeKm: 461, chargeKwAc: 7.4, chargeKwDc: 76, connector: 'CCS2' },
  // https://www.zigwheels.com/mg-motor-cars/comet-ev/executive
  { id: 'mg-comet', name: 'Comet EV (17.3 kWh)', maker: 'MG', type: 'car', batteryKwh: 17.3, rangeKm: 230, chargeKwAc: 3.3, chargeKwDc: null, connector: 'Unknown' },
  // https://www.carwale.com/mg-cars/comet-ev/excite-fc/
  { id: 'mg-comet-fc-17-4', name: 'Comet EV FC (17.4 kWh)', maker: 'MG', type: 'car', batteryKwh: 17.4, rangeKm: 230, chargeKwAc: 7.4, chargeKwDc: null, connector: 'Unknown' },
  { id: 'mg-windsor', name: 'Windsor EV', maker: 'MG', type: 'car', batteryKwh: 38, rangeKm: 331, chargeKwAc: 7.4, chargeKwDc: 60, connector: 'CCS2' },
  { id: 'mahindra-xuv400', name: 'XUV400', maker: 'Mahindra', type: 'car', batteryKwh: 39.4, rangeKm: 469, chargeKwAc: 7.2, chargeKwDc: 50, connector: 'CCS2' },
  { id: 'mahindra-be6', name: 'BE 6', maker: 'Mahindra', type: 'car', batteryKwh: 59, rangeKm: 535, chargeKwAc: 7.2, chargeKwDc: 140, connector: 'CCS2' },
  { id: 'mahindra-xev9e', name: 'XEV 9e', maker: 'Mahindra', type: 'car', batteryKwh: 79, rangeKm: 620, chargeKwAc: 11, chargeKwDc: 175, connector: 'CCS2' },
  { id: 'hyundai-kona', name: 'Kona Electric', maker: 'Hyundai', type: 'car', batteryKwh: 39.2, rangeKm: 452, chargeKwAc: 7.2, chargeKwDc: 50, connector: 'CCS2' },
  { id: 'hyundai-ioniq5', name: 'IONIQ 5', maker: 'Hyundai', type: 'car', batteryKwh: 72.6, rangeKm: 631, chargeKwAc: 11, chargeKwDc: 350, connector: 'CCS2' },
  { id: 'byd-atto3', name: 'Atto 3', maker: 'BYD', type: 'car', batteryKwh: 60.5, rangeKm: 521, chargeKwAc: 7, chargeKwDc: 80, connector: 'CCS2' },
  { id: 'byd-seal', name: 'Seal', maker: 'BYD', type: 'car', batteryKwh: 82.5, rangeKm: 700, chargeKwAc: 11, chargeKwDc: 150, connector: 'CCS2' },
  { id: 'citroen-ec3', name: 'eC3', maker: 'Citroen', type: 'car', batteryKwh: 29.4, rangeKm: 320, chargeKwAc: 3.3, chargeKwDc: 50, connector: 'CCS2' },
  { id: 'bmw-i4', name: 'i4', maker: 'BMW', type: 'car', batteryKwh: 83.9, rangeKm: 590, chargeKwAc: 11, chargeKwDc: 205, connector: 'CCS2' },
  { id: 'kia-ev6', name: 'EV6', maker: 'Kia', type: 'car', batteryKwh: 77.4, rangeKm: 528, chargeKwAc: 11, chargeKwDc: 239, connector: 'CCS2' },
  { id: 'mercedes-eqc', name: 'EQC', maker: 'Mercedes-Benz', type: 'car', batteryKwh: 80, rangeKm: 471, chargeKwAc: 11, chargeKwDc: 110, connector: 'CCS2' },
  { id: 'volta-xc40', name: 'XC40 Recharge', maker: 'Volvo', type: 'car', batteryKwh: 78, rangeKm: 418, chargeKwAc: 11, chargeKwDc: 150, connector: 'CCS2' },
  // https://www.carwale.com/maruti-suzuki-cars/e-vitara/delta/
  { id: 'maruti-e-vitara-49', name: 'e Vitara (49 kWh)', maker: 'Maruti Suzuki', type: 'car', batteryKwh: 49, rangeKm: 440, chargeKwAc: null, chargeKwDc: null, connector: 'CCS2' },
  // https://www.carwale.com/maruti-suzuki-cars/e-vitara/alpha/
  { id: 'maruti-e-vitara-61', name: 'e Vitara (61 kWh)', maker: 'Maruti Suzuki', type: 'car', batteryKwh: 61, rangeKm: 543, chargeKwAc: null, chargeKwDc: null, connector: 'Unknown' },
  // https://www.carwale.com/tata-cars/harrier-ev/adventure/
  { id: 'tata-harrier-ev-65', name: 'Harrier EV (65 kWh, 2WD)', maker: 'Tata', type: 'car', batteryKwh: 65, rangeKm: 538, chargeKwAc: null, chargeKwDc: null, connector: 'CCS2' },
  // https://www.carwale.com/hyundai-cars/creta-electric/executive/
  { id: 'hyundai-creta-electric-42', name: 'Creta Electric (42 kWh)', maker: 'Hyundai', type: 'car', batteryKwh: 42, rangeKm: 420, chargeKwAc: null, chargeKwDc: null, connector: 'CCS2' },

  // Scooters
  { id: 'ather-450x', name: '450X', maker: 'Ather', type: 'scooter', batteryKwh: 3.7, rangeKm: 161, chargeKwAc: 1.5, chargeKwDc: 0, connector: 'Ather Grid' },
  { id: 'ola-s1-pro', name: 'S1 Pro', maker: 'Ola Electric', type: 'scooter', batteryKwh: 4, rangeKm: 195, chargeKwAc: 1.5, chargeKwDc: 0, connector: 'Type 2' },
  { id: 'ola-s1-air', name: 'S1 Air', maker: 'Ola Electric', type: 'scooter', batteryKwh: 3, rangeKm: 151, chargeKwAc: 1.5, chargeKwDc: 0, connector: 'Type 2' },
  { id: 'tvs-iqube', name: 'iQube', maker: 'TVS', type: 'scooter', batteryKwh: 3.4, rangeKm: 145, chargeKwAc: 1.5, chargeKwDc: 0, connector: 'Type 2' },
  { id: 'bajaj-chetak', name: 'Chetak', maker: 'Bajaj', type: 'scooter', batteryKwh: 3.2, rangeKm: 153, chargeKwAc: 1.5, chargeKwDc: 0, connector: 'Type 2' },
  { id: 'hero-vida-v1', name: 'Vida V1', maker: 'Hero MotoCorp', type: 'scooter', batteryKwh: 3.94, rangeKm: 165, chargeKwAc: 1.5, chargeKwDc: 0, connector: 'Type 2' },
  { id: 'bgauss-d15', name: 'D15', maker: 'Bgauss', type: 'scooter', batteryKwh: 3.2, rangeKm: 132, chargeKwAc: 1.5, chargeKwDc: 0, connector: 'Type 2' },
  { id: 'ampere-magnus', name: 'Magnus EX', maker: 'Ampere', type: 'scooter', batteryKwh: 2.3, rangeKm: 121, chargeKwAc: 1.5, chargeKwDc: 0, connector: 'Type 2' },
  // https://www.atherenergy.com/rizta/specifications and https://www.bikewale.com/ather-bikes/rizta/
  { id: 'ather-rizta-2-9', name: 'Rizta (2.9 kWh)', maker: 'Ather', type: 'scooter', batteryKwh: 2.9, rangeKm: 123, chargeKwAc: null, chargeKwDc: null, connector: 'Unknown' },
  { id: 'ather-rizta-3-5', name: 'Rizta (3.5 kWh)', maker: 'Ather', type: 'scooter', batteryKwh: 3.5, rangeKm: 160, chargeKwAc: null, chargeKwDc: null, connector: 'Unknown' },

  // Bikes
  { id: 'revolt-rv400', name: 'RV400', maker: 'Revolt', type: 'bike', batteryKwh: 3.24, rangeKm: 150, chargeKwAc: 1.5, chargeKwDc: 0, connector: 'Type 2' },
  { id: 'tork-kratos', name: 'Kratos R', maker: 'Tork', type: 'bike', batteryKwh: 4, rangeKm: 189, chargeKwAc: 1.5, chargeKwDc: 0, connector: 'Type 2' },
  { id: 'ultraviolette-f77', name: 'F77 Mach 2', maker: 'Ultraviolette', type: 'bike', batteryKwh: 7.1, rangeKm: 275, chargeKwAc: 1.5, chargeKwDc: 6.6, connector: 'Type 2' },
  { id: 'oben-rorr', name: 'Rorr EZ', maker: 'Oben', type: 'bike', batteryKwh: 4.4, rangeKm: 176, chargeKwAc: 1.5, chargeKwDc: 0, connector: 'Type 2' },
  // https://www.bikewale.com/revolt-bikes/rv1/
  { id: 'revolt-rv1-2-2', name: 'RV1 (2.2 kWh)', maker: 'Revolt', type: 'bike', batteryKwh: 2.2, rangeKm: 100, chargeKwAc: null, chargeKwDc: null, connector: 'Unknown' },
  { id: 'revolt-rv1-3-24', name: 'RV1 Plus (3.24 kWh)', maker: 'Revolt', type: 'bike', batteryKwh: 3.24, rangeKm: 160, chargeKwAc: null, chargeKwDc: null, connector: 'Unknown' },

];

const legacyVehicles: Vehicle[] = [
  { id: 'mahindra-treo', name: 'Treo Zor', maker: 'Mahindra Last Mile Mobility', type: 'rickshaw', batteryKwh: 7.37, rangeKm: 125, chargeKwAc: 3.3, chargeKwDc: 0, connector: 'Type 2' },
  { id: 'piaggio-ape-e', name: 'Ape E-Xtra', maker: 'Piaggio', type: 'rickshaw', batteryKwh: 8.6, rangeKm: 145, chargeKwAc: 3.3, chargeKwDc: 0, connector: 'Type 2' },
  { id: 'yatri-e-p1', name: 'E-P1', maker: 'Yatri', type: 'rickshaw', batteryKwh: 9.9, rangeKm: 152, chargeKwAc: 3.3, chargeKwDc: 0, connector: 'Type 2' },
];

export function vehicleById(id: string | null | undefined): Vehicle | undefined {
  if (!id) return undefined;
  return vehicles.find((v) => v.id === id) ?? legacyVehicles.find((v) => v.id === id);
}

export function vehicleLabel(v: Vehicle): string {
  return `${v.maker} ${v.name}`;
}
