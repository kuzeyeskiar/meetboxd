"use client";

/**
 * Icon set: Phosphor, one family, one stroke language. Names are Meetboxd's own
 * so call sites read by intent ("IconTicket" = Double Feature) and the library
 * can change without touching screens.
 */
import {
  ArrowCounterClockwise,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Camera,
  Cards,
  CaretDown,
  CaretRight,
  ChatCircle,
  Check,
  Copy,
  DownloadSimple,
  FilmReel,
  Heart,
  Info,
  Keyboard,
  MagnifyingGlass,
  MapPin,
  PaperPlaneTilt,
  Plus,
  Quotes,
  SlidersHorizontal,
  Sparkle,
  Star,
  Ticket,
  Trash,
  User,
  X,
  type Icon as PhosphorIcon,
  type IconWeight,
} from "@phosphor-icons/react";

export interface IconProps {
  size?: number;
  className?: string;
  weight?: IconWeight;
}

const make = (Glyph: PhosphorIcon, defaultWeight: IconWeight = "regular") =>
  function Icon({ size = 20, className, weight = defaultWeight }: IconProps) {
    return <Glyph size={size} weight={weight} className={className} aria-hidden focusable={false} />;
  };

export const IconDiscover = make(Cards);
export const IconChat = make(ChatCircle);
export const IconUser = make(User);
export const IconX = make(X);
export const IconHeart = make(Heart);
export const IconReel = make(FilmReel);
export const IconInfo = make(Info);
export const IconSliders = make(SlidersHorizontal);
export const IconArrowLeft = make(ArrowLeft);
export const IconArrowRight = make(ArrowRight);
export const IconArrowUp = make(ArrowUp);
export const IconSend = make(PaperPlaneTilt);
export const IconSearch = make(MagnifyingGlass);
export const IconCheck = make(Check, "bold");
export const IconPlus = make(Plus);
export const IconSpark = make(Sparkle);
export const IconDownload = make(DownloadSimple);
export const IconCopy = make(Copy);
export const IconChevronRight = make(CaretRight);
export const IconChevronDown = make(CaretDown);
export const IconTrash = make(Trash);
export const IconRefresh = make(ArrowCounterClockwise);
export const IconTicket = make(Ticket);
export const IconQuote = make(Quotes, "fill");
export const IconExternal = make(ArrowUpRight);
export const IconKeyboard = make(Keyboard);
export const IconCamera = make(Camera);
export const IconStar = make(Star, "fill");
export const IconPin = make(MapPin);
