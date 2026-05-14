import { Varela_Round, Roboto } from "next/font/google";
import localFont from "next/font/local";

export const varela = Varela_Round({
  weight: "400",
  variable: "--font-varela",
  subsets: ["latin-ext"],
});
export const roboto = Roboto({
  weight: ["400", "500", "700"],
  variable: "--font-roboto",
  subsets: ["latin"],
});

export const helvetica = localFont({
  src: "../../public/fonts/Helvetica.ttf",
  weight: "400",
  style: "normal",
  display: "swap",
});
