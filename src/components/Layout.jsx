import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { useI18n } from "../context/I18nContext";
import Header from "./Header";
import OfflineBanner from "./OfflineBanner";
import Loader from "./Loader";
import CompareBar from "./CompareBar";
import SpaceBackground from "./SpaceBackground";

export default function Layout() {
  const { t } = useI18n();

  return (
    <div className="app">
      <SpaceBackground />
      <OfflineBanner />
      <Header />
      <main className="main">
        <Suspense fallback={<Loader />}>
          <Outlet />
        </Suspense>
      </main>
      <footer className="footer">{t("footer.text")}</footer>
      <CompareBar />
    </div>
  );
}
