import { useEffect, useState } from "react";
import type { ComponentType, SVGProps } from "react";
import {
  ArrowTrendingDownIcon,
  ArrowTrendingUpIcon,
  FireIcon,
  MoonIcon,
  RocketLaunchIcon,
  SparklesIcon,
  TrophyIcon,
} from "@heroicons/react/24/outline";
import { API_URL } from "@/lib/config";
import { TokenService } from "@/utils/auth";

// Matches WeeklyInsight.THEMES and serialize() in the backend's insights app.
type Theme =
  | "more_active"
  | "less_active"
  | "rest"
  | "consistency"
  | "new_activity"
  | "leaderboard"
  | "first_week";

type WeeklyInsight = {
  id: number;
  week_start: string; // ISO date of the week's Monday
  week_end: string;
  headline: string;
  detail: string;
  theme: Theme;
};

const THEME_ICONS: Record<Theme, ComponentType<SVGProps<SVGSVGElement>>> = {
  more_active: ArrowTrendingUpIcon,
  less_active: ArrowTrendingDownIcon,
  rest: MoonIcon,
  consistency: FireIcon,
  new_activity: SparklesIcon,
  leaderboard: TrophyIcon,
  first_week: RocketLaunchIcon,
};

async function authGet<T>(path: string): Promise<T> {
  const token = TokenService.getAccessToken();
  const res = await fetch(`${API_URL}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
  return res.json();
}

// Parse as local time: new Date("2026-10-05") is UTC midnight, which shows as Oct 4 in the US.
const toDate = (iso: string) => new Date(`${iso}T00:00:00`);

/** "Oct 5 – 11", or "Sep 28 – Oct 4" when the week spans two months. */
const formatWeek = (start: string, end: string) => {
  const from = toDate(start);
  const to = toDate(end);
  const month = (d: Date) => d.toLocaleDateString("en-US", { month: "short" });
  const tail = from.getMonth() === to.getMonth() ? `${to.getDate()}` : `${month(to)} ${to.getDate()}`;
  return `${month(from)} ${from.getDate()} – ${tail}`;
};

const ThemeIcon = ({ theme, className }: { theme: Theme; className: string }) => {
  const Icon = THEME_ICONS[theme] ?? SparklesIcon;
  return <Icon className={className} aria-hidden="true" />;
};

/**
 * The AI-written observation about the signed-in user's last completed week, e.g. "You ran
 * twice as much this week as in a usual week". Generated every Monday by the backend; renders
 * nothing until the user has their first one.
 */
const WeeklyInsightCard = () => {
  const [latest, setLatest] = useState<WeeklyInsight | null>(null);
  const [past, setPast] = useState<WeeklyInsight[] | null>(null);
  const [showPast, setShowPast] = useState(false);
  const [pastError, setPastError] = useState(false);

  useEffect(() => {
    authGet<{ insight: WeeklyInsight | null }>("/api/insights/latest/")
      .then((data) => setLatest(data.insight))
      .catch(() => setLatest(null)); // an extra on the profile, so fail quietly
  }, []);

  const togglePast = () => {
    const opening = !showPast;
    setShowPast(opening);
    if (!opening || past !== null) return;
    setPastError(false);
    authGet<{ insights: WeeklyInsight[] }>("/api/insights/")
      .then((data) => setPast(data.insights.filter((i) => i.id !== latest?.id)))
      .catch(() => setPastError(true));
  };

  if (!latest) return null;

  return (
    <div className="bg-white rounded-lg shadow-md p-5 sm:p-8 mb-6 md:mb-8">
      <div className="flex items-start gap-4">
        <div className="shrink-0 rounded-full bg-primary-100 p-3">
          <ThemeIcon theme={latest.theme} className="h-6 w-6 sm:h-7 sm:w-7 text-secondary-500" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs sm:text-sm font-semibold uppercase tracking-wide text-secondary-500">
              Your week · {formatWeek(latest.week_start, latest.week_end)}
            </span>
            <span
              className="rounded-full bg-accent-400/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent-600"
              title="Written by AI from the workouts you logged"
            >
              AI insight
            </span>
          </div>

          <p className="text-lg sm:text-xl font-bold text-gray-900">{latest.headline}</p>
          {latest.detail && <p className="mt-1 text-sm sm:text-base text-gray-600">{latest.detail}</p>}

          <button
            onClick={togglePast}
            className="mt-3 text-sm font-semibold text-primary-500 hover:text-secondary-600 transition"
          >
            {showPast ? "Hide past weeks" : "Past weeks"}
          </button>

          {showPast && (
            <div className="mt-3 border-t border-gray-200 pt-3">
              {pastError && <p className="text-sm text-red-500">Couldn't load past weeks.</p>}
              {!pastError && past === null && <p className="text-sm text-gray-500">Loading…</p>}
              {past?.length === 0 && <p className="text-sm text-gray-500">This is your first weekly insight.</p>}
              {past && past.length > 0 && (
                <ul className="space-y-3">
                  {past.map((insight) => (
                    <li key={insight.id} className="flex items-start gap-3">
                      <ThemeIcon theme={insight.theme} className="mt-0.5 h-5 w-5 shrink-0 text-primary-500" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-gray-500">
                          {formatWeek(insight.week_start, insight.week_end)}
                        </p>
                        <p className="text-sm text-gray-800">{insight.headline}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WeeklyInsightCard;
