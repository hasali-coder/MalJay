import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { TrendingUp, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { format, subDays, subWeeks, subMonths, startOfDay, startOfWeek, startOfMonth, isAfter } from "date-fns";

type Metric = "uploads" | "escapes";
type Range = "14D" | "12W" | "12M";

interface DataPoint {
  label: string;
  value: number;
}

const GOLD = "#C8A86B";
const GOLD_HIGHLIGHT = "#D6BB7C";

const InsightsChart = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [metric, setMetric] = useState<Metric>("uploads");
  const [range, setRange] = useState<Range>("12W");
  const [mediaRows, setMediaRows] = useState<{ created_at: string }[]>([]);
  const [albumRows, setAlbumRows] = useState<{ created_at: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [accountAge, setAccountAge] = useState(30);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      setLoading(true);
      const since = subMonths(new Date(), 12).toISOString();
      const [mediaRes, albumRes] = await Promise.all([
        supabase
          .from("media")
          .select("created_at")
          .eq("user_id", user.id)
          .gte("created_at", since),
        supabase
          .from("albums")
          .select("created_at")
          .eq("user_id", user.id)
          .gte("created_at", since),
      ]);
      setMediaRows((mediaRes.data as any) || []);
      setAlbumRows((albumRes.data as any) || []);

      // Determine account age
      const { data: profile } = await supabase
        .from("profiles")
        .select("created_at")
        .eq("id", user.id)
        .single();
      if (profile) {
        const days = Math.ceil(
          (Date.now() - new Date(profile.created_at).getTime()) / (1000 * 60 * 60 * 24)
        );
        setAccountAge(days);
      }
      setLoading(false);
    };
    fetchData();
  }, [user]);

  // Auto-select default range based on account age
  useEffect(() => {
    if (accountAge < 14) setRange("14D");
  }, [accountAge]);

  const availableRanges = useMemo(() => {
    const ranges: Range[] = ["14D"];
    if (accountAge >= 7) ranges.push("12W");
    if (accountAge >= 30) ranges.push("12M");
    return ranges;
  }, [accountAge]);

  const chartData = useMemo(() => {
    const now = new Date();
    const rows = metric === "uploads" ? mediaRows : albumRows;
    const dates = rows.map((r) => new Date(r.created_at));

    if (range === "14D") {
      const buckets: DataPoint[] = [];
      for (let i = 13; i >= 0; i--) {
        const day = startOfDay(subDays(now, i));
        const nextDay = startOfDay(subDays(now, i - 1));
        const count = dates.filter((d) => d >= day && d < nextDay).length;
        buckets.push({ label: format(day, "MMM d"), value: count });
      }
      return buckets;
    }

    if (range === "12W") {
      const buckets: DataPoint[] = [];
      for (let i = 11; i >= 0; i--) {
        const weekStart = startOfWeek(subWeeks(now, i), { weekStartsOn: 1 });
        const weekEnd = startOfWeek(subWeeks(now, i - 1), { weekStartsOn: 1 });
        const count = dates.filter((d) => d >= weekStart && d < weekEnd).length;
        buckets.push({ label: format(weekStart, "MMM d"), value: count });
      }
      return buckets;
    }

    // 12M
    const buckets: DataPoint[] = [];
    for (let i = 11; i >= 0; i--) {
      const monthStart = startOfMonth(subMonths(now, i));
      const monthEnd = startOfMonth(subMonths(now, i - 1));
      const count = dates.filter((d) => d >= monthStart && d < monthEnd).length;
      buckets.push({ label: format(monthStart, "MMM"), value: count });
    }
    return buckets;
  }, [metric, range, mediaRows, albumRows]);

  const totalThisPeriod = useMemo(() => chartData.reduce((s, d) => s + d.value, 0), [chartData]);
  const bestBucket = useMemo(() => {
    const max = Math.max(...chartData.map((d) => d.value), 0);
    const item = chartData.find((d) => d.value === max);
    return { value: max, label: item?.label || "" };
  }, [chartData]);

  const hasData = totalThisPeriod > 0;
  const rangeLabel =
    range === "14D" ? "last 14 days" : range === "12W" ? "last 12 weeks" : "last 12 months";
  const bucketLabel = range === "14D" ? "day" : range === "12W" ? "week" : "month";

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div className="rounded-xl px-3 py-2 glass text-xs shadow-soft">
        <p className="text-muted-foreground font-body">{label}</p>
        <p className="font-display font-semibold" style={{ color: GOLD }}>
          {payload[0].value} {metric === "uploads" ? "uploads" : "escapes"}
        </p>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="mb-8"
    >
      <div className="rounded-2xl glass shadow-soft overflow-hidden">
        {/* Header */}
        <div className="p-4 pb-2">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-4 h-4" style={{ color: GOLD }} />
              <h2 className="text-lg font-display font-semibold text-foreground">Insights</h2>
            </div>
            {/* Time range filter */}
            <div className="flex gap-1 rounded-lg bg-card/80 p-0.5">
              {availableRanges.map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`px-2.5 py-1 rounded-md text-xs font-body font-medium transition-all ${
                    range === r
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  style={range === r ? { backgroundColor: `${GOLD}22`, color: GOLD } : {}}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          {/* Subtitle + metric toggle */}
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground font-body">
              {metric === "uploads" ? "Uploads" : "Escapes"} ({rangeLabel})
            </p>
            <div className="flex gap-1 rounded-lg bg-card/80 p-0.5">
              {(["uploads", "escapes"] as Metric[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setMetric(m)}
                  className={`px-2.5 py-1 rounded-md text-xs font-body font-medium capitalize transition-all ${
                    metric === m
                      ? "text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                  style={metric === m ? { backgroundColor: `${GOLD}22`, color: GOLD } : {}}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Chart */}
        <div className="px-2 pb-2">
          {loading ? (
            <div className="h-[200px] sm:h-[260px] flex items-center justify-center">
              <div className="w-6 h-6 border-2 border-t-transparent rounded-full animate-spin" style={{ borderColor: `${GOLD}44`, borderTopColor: "transparent" }} />
            </div>
          ) : !hasData ? (
            <div className="h-[200px] sm:h-[260px] flex flex-col items-center justify-center gap-3">
              <p className="text-sm text-muted-foreground font-body text-center px-6">
                Your insights will appear after you add a few moments.
              </p>
              <button
                onClick={() => navigate("/create")}
                className="px-4 py-2 rounded-xl bg-gradient-warm text-primary-foreground font-body font-medium text-sm flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add Escapade
              </button>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={window.innerWidth < 640 ? 200 : 260}>
              <LineChart data={chartData} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.3} />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  tickLine={false}
                  axisLine={false}
                  interval={range === "14D" ? 2 : range === "12M" ? 1 : 1}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={GOLD}
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: GOLD, strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: GOLD_HIGHLIGHT, strokeWidth: 2, stroke: GOLD }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>

        {/* KPI chips */}
        {hasData && !loading && (
          <div className="px-4 pb-4 flex gap-2">
            <div className="flex-1 px-3 py-2 rounded-xl bg-card/80 border border-border/30">
              <p className="text-[10px] text-muted-foreground font-body">
                Best {bucketLabel}
              </p>
              <p className="text-sm font-display font-semibold" style={{ color: GOLD }}>
                {bestBucket.value} {metric}
              </p>
              <p className="text-[10px] text-muted-foreground font-body">{bestBucket.label}</p>
            </div>
            <div className="flex-1 px-3 py-2 rounded-xl bg-card/80 border border-border/30">
              <p className="text-[10px] text-muted-foreground font-body">Total this period</p>
              <p className="text-sm font-display font-semibold" style={{ color: GOLD }}>
                {totalThisPeriod}
              </p>
              <p className="text-[10px] text-muted-foreground font-body">{metric}</p>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default InsightsChart;
