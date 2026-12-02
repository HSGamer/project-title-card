// Base config unions
export type BackgroundType = "solid" | "gradient" | "glass" | "image";
export type GradientDirection = "to-r" | "to-br" | "to-b" | "to-bl" | "radial";
export type BorderStyle = "solid" | "dashed" | "dotted" | "none";
export type ShadowEffect = "none" | "subtle" | "soft" | "glow" | "strong";
export type ImageShape = "original" | "rounded" | "circle";
export type TitleFontWeight = "400" | "500" | "600" | "700" | "800" | "900";
export type DescriptionFontWeight = "300" | "400" | "500" | "600" | "700";
export type TextAlign = "left" | "center" | "right";
export type VerticalAlign = "top" | "middle" | "bottom";
export type IconPosition = "left" | "right" | "none";
export type ImagePosition = "left" | "right";
export type StatusPosition = "right" | "left";

// Configuration types
export interface BackgroundConfig {
  /** Background style type */
  type: BackgroundType;
  /** Background solid color hex or CSS color */
  color: string;
  /** Gradient start color */
  gradientStart: string;
  /** Gradient end color */
  gradientEnd: string;
  /** Gradient middle color (optional) */
  gradientMiddle?: string;
  /** Gradient direction */
  gradientDirection: GradientDirection;
  /** Background opacity (0-1) */
  opacity: number;
  /** Background image URL/data URI */
  imageUrl?: string;
  /** Background image opacity (0-1) */
  imageOpacity?: number;
  /** Background overlay color */
  overlayColor?: string;
  /** Background overlay opacity (0-1) */
  overlayOpacity?: number;
}

export interface BorderConfig {
  /** Border stroke color */
  color: string;
  /** Border thickness in px */
  width: number;
  /** Border line style */
  style: BorderStyle;
  /** Border corner radius in px */
  radius: number;
  /** Border outer margin in px */
  margin: number;
  /** Border shadow/elevation effect */
  shadow: ShadowEffect;
  /** Neon glow color (when shadow is glow) */
  glowColor?: string;
}

export interface TitleFontConfig {
  /** Title text color */
  color: string;
  /** Title font family name */
  fontFamily: string;
  /** Title font weight */
  fontWeight: TitleFontWeight;
  /** Title font size in px */
  fontSize: number;
  /** Title letter spacing in px */
  letterSpacing: number;
  /** Force uppercase title text */
  uppercase: boolean;
}

export interface DescriptionFontConfig {
  /** Description text color */
  color: string;
  /** Description font family name */
  fontFamily: string;
  /** Description font weight */
  fontWeight: DescriptionFontWeight;
  /** Description font size in px */
  fontSize: number;
  /** Description line height multiplier */
  lineHeight: number;
  /** Description text opacity (0-1) */
  opacity: number;
}

export interface ImageConfig {
  /** Logo / illustration image URL or data URI */
  url: string;
  /** Image crop shape */
  shape: ImageShape;
  /** Image dimensions in px */
  size: number;
  /** Whether to display the logo image */
  show: boolean;
  /** Logo vertical alignment (top, middle, bottom) */
  verticalAlign?: VerticalAlign;
  /** Logo vertical offset in px (shift up/down) */
  verticalOffset?: number;
  /** Logo horizontal offset in px (shift left/right) */
  horizontalOffset?: number;
}

/** Options shared by every layout format. */
export interface BaseCardOptions {
  /** Card layout format */
  generateType: string;
  /** Card main title text */
  title: string;
  background: BackgroundConfig;
  /** Split panel background (for split variants) */
  splitBackground?: BackgroundConfig;
  border: BorderConfig;
  titleFont: TitleFontConfig;
  image: ImageConfig;
  /** Text horizontal alignment */
  textAlign?: TextAlign;
  /** Content vertical alignment (top, middle, bottom) */
  verticalAlign?: VerticalAlign;
  /** Content/text vertical offset in px (shift up/down) */
  verticalOffset?: number;
  /** Content/text horizontal offset in px (shift left/right) */
  horizontalOffset?: number;
  [key: string]: any;
}

export type GenerateType = string;
export type LayoutFormatType = string;

/**
 * Universal Card Options structure.
 * Extensible for any registered layout format.
 */
export type CardOptions = BaseCardOptions & {
  description?: string;
  descriptionFont?: DescriptionFontConfig;
};
