import {Ward} from "./Ward";

export interface District {
  name: string;
  code: number;
  wards: Ward[];
}
