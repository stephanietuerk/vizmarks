export interface RulesDimensions {
  /** Whether the rules are horizontal, positioned by the y scale, or vertical, positioned by the x scale. */
  readonly isHorizontal: boolean;
}

export const HORIZONTAL_RULE_DIMENSIONS: RulesDimensions = {
  isHorizontal: true,
};

export const VERTICAL_RULE_DIMENSIONS: RulesDimensions = {
  isHorizontal: false,
};
