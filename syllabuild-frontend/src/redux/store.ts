// src/redux/store.ts
import { configureStore } from "@reduxjs/toolkit";
import courseReducer from "./courseSlice";

export const store = configureStore({
  reducer: {
    course: courseReducer,
  },
});

// Infer RootState and AppDispatch types from store itself
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
