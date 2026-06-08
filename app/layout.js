import { Inter } from "next/font/google";
import 'leaflet/dist/leaflet.css';
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "KaamSetu | Connecting Workers with Customers",
  description: "A mobile & web platform connecting customers with nearby verified blue-collar workers.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="app-wrapper">
          {children}
        </div>
      </body>
    </html>
  );
}
