import { combineReducers } from '@reduxjs/toolkit'
import settingsReducer from '../../features/settings/store/settingsSlice'
import entitiesUiReducer from '../../features/entities/store/entitiesUiSlice'
import filterReducer from '../../features/filter/store/filterSlice'

export const rootReducer = combineReducers({
  settings: settingsReducer,
  entitiesUi: entitiesUiReducer,
  filter: filterReducer,
})

export type RootState = ReturnType<typeof rootReducer>
