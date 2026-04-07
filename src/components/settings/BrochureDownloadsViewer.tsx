import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { BarChart3, Download, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface DownloadStat {
  document_name: string;
  file_name: string;
  count: number;
}

export const BrochureDownloadsViewer = () => {
  const [stats, setStats] = useState<DownloadStat[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('brochure_downloads')
      .select('document_name, file_name, downloaded_at');

    if (!error && data) {
      const grouped: Record<string, DownloadStat> = {};
      data.forEach((row: any) => {
        const key = row.file_name;
        if (!grouped[key]) {
          grouped[key] = { document_name: row.document_name, file_name: row.file_name, count: 0 };
        }
        grouped[key].count++;
      });
      const sorted = Object.values(grouped).sort((a, b) => b.count - a.count);
      setStats(sorted);
      setTotalCount(data.length);
    }
    setLoading(false);
  };

  useEffect(() => { fetchStats(); }, []);

  const maxCount = stats.length > 0 ? stats[0].count : 1;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-primary" />
          <h3 className="font-semibold text-lg">Brochure Downloads</h3>
          <span className="text-sm text-muted-foreground">({totalCount} total)</span>
        </div>
        <Button variant="outline" size="sm" onClick={fetchStats} disabled={loading}>
          <RefreshCw className={`w-4 h-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {stats.length === 0 && !loading && (
        <p className="text-sm text-muted-foreground">No downloads recorded yet.</p>
      )}

      <div className="space-y-3">
        {stats.map((stat) => (
          <div key={stat.file_name} className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <Download className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="font-medium">{stat.document_name}</span>
              </div>
              <span className="text-muted-foreground font-mono">{stat.count}</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-500"
                style={{ width: `${(stat.count / maxCount) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
