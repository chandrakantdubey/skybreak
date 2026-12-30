import { isValidInitials } from "@skybreak/shared";

export interface InitialsEditor {
  readonly value: string;
  readonly valid: boolean;
  step(slot: number, direction: 1 | -1): void;
}

const A = 65;
const LETTERS = 26;

export function createInitialsEditor(): InitialsEditor {
  const codes = [0, 0, 0];

  return {
    get value() {
      return codes.map((code) => String.fromCharCode(A + code)).join("");
    },
    get valid() {
      return isValidInitials(this.value);
    },
    step(slot, direction) {
      if (slot < 0 || slot >= codes.length) return;
      codes[slot] = (((codes[slot] as number) + direction) % LETTERS + LETTERS) % LETTERS;
    },
  };
}
