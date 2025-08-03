export interface IPlayer {
  _id: string;
  first_name: string;
  last_name?: string;
  username?: string;
  score: number;
  ref_id: string;
  referrals: string[];
  is_premium: boolean;
  boostLevels: {
    Multitap: number;
    EnergyLimit: number;
    RechargingSpeed: number;
  };
  not: number;
  taps?: number;
  status?: string;
  lastActiveAt?: Date;
  team_id?: string;
}