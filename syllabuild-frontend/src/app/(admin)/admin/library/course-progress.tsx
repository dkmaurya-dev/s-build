import { Box, LinearProgress, Typography, CircularProgress } from "@mui/material";
import { useState, useEffect } from "react";

type Props = {
  taskId: string;
};

export default function CourseProgress({ taskId }: Props) {
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!taskId) return;

    const fetchProgress = async () => {
      try {
        setLoading(true);
        const res = await fetch(
          `${process.env.NEXT_PUBLIC_BASE_API_URL}course/task/${taskId}`
        );
        const data = await res.json();

        setProgress(data.progress);

        if (data.progress >= 100 || data.state === "FAILED") {
          clearInterval(interval);
        }
      } catch (error) {
        console.error("Failed to fetch task status", error);
        setLoading(false);
        clearInterval(interval); // stop on error too
      } finally {
        setLoading(false);
      }
    };

    fetchProgress(); // Initial fetch immediately

    const interval = setInterval(fetchProgress, 20000); // 20s interval

    return () => clearInterval(interval);
  }, [taskId]);

  if (!taskId) return null;

  return (
    <div className="w-full space-y-4">
      <div className="flex items-center justify-between mb-1">
        <Typography variant="body2" className="font-semibold text-gray-700 dark:text-gray-300">
          {loading ? "Updating..." : `Progress: ${progress}%`}
        </Typography>
        {loading && (
          <CircularProgress size={16} className="text-brand-500" />
        )}
      </div>
      
      <Box className="w-full">
        <LinearProgress 
          variant="determinate" 
          value={progress} 
          className="h-3 rounded-full bg-gray-100 dark:bg-gray-800"
          sx={{
            '& .MuiLinearProgress-bar': {
              borderRadius: 5,
              backgroundColor: '#465fff', // brand-500
            }
          }}
        />
      </Box>

      <Typography variant="caption" className="text-gray-500 dark:text-gray-400 block text-center mt-2 italic">
        Course generation is in progress. This may take a few minutes.
      </Typography>
    </div>
  );
}
