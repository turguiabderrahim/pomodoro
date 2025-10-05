// src/App.js
import React, { useState, useEffect, useRef } from 'react';
import './App.css';

// Helper function to get data from local storage or return a default
const getFromLocalStorage = (key, defaultValue) => {
  try {
    const storedValue = localStorage.getItem(key);
    return storedValue ? JSON.parse(storedValue) : defaultValue;
  } catch (error) {
    console.error("Error reading from local storage:", error);
    return defaultValue;
  }
};

// Helper function to set data to local storage
const setToLocalStorage = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error("Error writing to local storage:", error);
  }
};

// Helper function to remove data from local storage
const removeFromLocalStorage = (key) => {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.error("Error removing from local storage:", error);
  }
};


function App() {
  // --- Constants for Session Durations ---
  const WORK_TIME_SECONDS = 25 * 60; // 25 minutes
  const SHORT_BREAK_TIME_SECONDS = 5 * 60; // 5 minutes
  const LONG_BREAK_TIME_SECONDS = 15 * 60; // 15 minutes
  const POMODOROS_FOR_LONG_BREAK = 4;

  // --- State Variables ---
  const [timer, setTimer] = useState(WORK_TIME_SECONDS);
  const [isWorkingSession, setIsWorkingSession] = useState(true);
  const [isActive, setIsActive] = useState(false);
  const [currentPomodoros, setCurrentPomodoros] = useState(0);
  const [totalPomodorosToday, setTotalPomodorosToday] = useState(
    getFromLocalStorage('totalPomodorosToday', 0)
  );
  const [pastSessions, setPastSessions] = useState(
    getFromLocalStorage('pastSessions', [])
  );

  const intervalRef = useRef(null);

  // --- Effects to save data to Local Storage ---
  useEffect(() => {
    setToLocalStorage('pastSessions', pastSessions);
  }, [pastSessions]);

  useEffect(() => {
    setToLocalStorage('totalPomodorosToday', totalPomodorosToday);
  }, [totalPomodorosToday]);


  // --- Timer Logic (useEffect) ---
  useEffect(() => {
    if (isActive && timer > 0) {
      intervalRef.current = setInterval(() => {
        setTimer((prevTimer) => prevTimer - 1);
      }, 1000);
    } else if (timer === 0) {
      clearInterval(intervalRef.current);

      if (isWorkingSession) {
        // Just finished a WORK session
        setCurrentPomodoros((prev) => prev + 1);
        setTotalPomodorosToday((prev) => prev + 1);

        setPastSessions((prevSessions) => [
          ...prevSessions,
          {
            id: Date.now(),
            type: 'Work',
            duration: WORK_TIME_SECONDS / 60,
            timestamp: new Date().toISOString(),
          },
        ]);

        if ((currentPomodoros + 1) % POMODOROS_FOR_LONG_BREAK === 0) {
          setIsWorkingSession(false);
          setTimer(LONG_BREAK_TIME_SECONDS);
        } else {
          setIsWorkingSession(false);
          setTimer(SHORT_BREAK_TIME_SECONDS);
        }
      } else {
        // Just finished a BREAK session
        setIsWorkingSession(true);
        setTimer(WORK_TIME_SECONDS);
        if (timer === LONG_BREAK_TIME_SECONDS) {
            setCurrentPomodoros(0);
        }
      }
      setIsActive(false);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [
    isActive,
    timer,
    isWorkingSession,
    currentPomodoros,
    WORK_TIME_SECONDS,
    SHORT_BREAK_TIME_SECONDS,
    LONG_BREAK_TIME_SECONDS,
    POMODOROS_FOR_LONG_BREAK,
  ]);

  // --- Timer Control Functions ---
  const startTimer = () => setIsActive(true);

  const stopTimer = () => {
    setIsActive(false);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
    }
  };

  const resetCurrentSession = () => { // Renamed from resetTimer to be more specific
    stopTimer();
    setIsWorkingSession(true);
    setTimer(WORK_TIME_SECONDS);
    setCurrentPomodoros(0);
  };

  const skipSession = () => {
    stopTimer();
    if (isWorkingSession) {
      setCurrentPomodoros((prev) => prev + 1);
      setTotalPomodorosToday((prev) => prev + 1);
      setPastSessions((prevSessions) => [
        ...prevSessions,
        {
          id: Date.now(),
          type: 'Work (Skipped)',
          duration: WORK_TIME_SECONDS / 60,
          timestamp: new Date().toISOString(),
        },
      ]);
      if ((currentPomodoros + 1) % POMODOROS_FOR_LONG_BREAK === 0) {
        setIsWorkingSession(false);
        setTimer(LONG_BREAK_TIME_SECONDS);
      } else {
        setIsWorkingSession(false);
        setTimer(SHORT_BREAK_TIME_SECONDS);
      }
    } else {
      setIsWorkingSession(true);
      setTimer(WORK_TIME_SECONDS);
      if (timer === LONG_BREAK_TIME_SECONDS) {
          setCurrentPomodoros(0);
      }
    }
  };

  // --- NEW: Function to Clear All Stored Data ---
  const clearAllData = () => {
    if (window.confirm("Are you sure you want to clear ALL stored Pomodoro data? This cannot be undone.")) {
      stopTimer(); // Ensure timer is stopped
      setTimer(WORK_TIME_SECONDS); // Reset current timer
      setIsWorkingSession(true); // Reset to work session
      setCurrentPomodoros(0); // Reset current cycle
      setTotalPomodorosToday(0); // Reset total for today
      setPastSessions([]); // Clear all past sessions

      // Also remove them from local storage
      removeFromLocalStorage('totalPomodorosToday');
      removeFromLocalStorage('pastSessions');

      alert("All Pomodoro data has been cleared!");
    }
  };


  // --- Helper Function to Format Time ---
  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  // --- Render ---
  return (
    <div className="pomodoro-app">
      <h1>Pomodoro Focus</h1>
      <div className="timer-display">
        <div className="session-type">
          {isWorkingSession ? 'Work Session' : 'Break Session'}
        </div>
        <div className="time">{formatTime(timer)}</div>
      </div>
      <div className="controls">
        {!isActive && timer > 0 && <button onClick={startTimer}>Start</button>}
        {isActive && <button onClick={stopTimer}>Pause</button>}
        <button onClick={resetCurrentSession}>Reset</button> {/* Updated button */}
        <button onClick={skipSession}>Skip</button>
      </div>

      <div className="session-info">
        <p>Current Cycle Pomodoros: {currentPomodoros} / {POMODOROS_FOR_LONG_BREAK}</p>
        <p>Total Pomodoros Today: {totalPomodorosToday}</p>
      </div>

      <div className="past-sessions">
        <h2>Past Work Sessions ({pastSessions.length})</h2>
        {pastSessions.length === 0 ? (
          <p>No sessions completed yet. Get to work!</p>
        ) : (
          <ul>
            {pastSessions.map((session) => (
              <li key={session.id}>
                <strong>{session.type}</strong> ({session.duration} min) at{' '}
                {new Date(session.timestamp).toLocaleTimeString()} on{' '}
                {new Date(session.timestamp).toLocaleDateString()}
              </li>
            ))}
          </ul>
        )}
        <button className="clear-data-button" onClick={clearAllData}>Clear All Data</button> {/* NEW BUTTON */}
      </div>
    </div>
  );
}

export default App;