import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type {
  AdvancedQueryPayload,
  DrawnShapeItem,
  FilterState,
  QueryTarget,
  SpatialOperator,
  SpatialShapeType,
} from './filter.types'

const initialState: FilterState = {
  target: 'all',
  keyword: '',
  selectValues: {},
  rangeValues: {},
  filterShape: null,
  shapeOperator: 'within',
  filterDrawMode: null,
  committedQuery: null,
  requestNonce: 0,
}

const filterSlice = createSlice({
  name: 'filter',
  initialState,
  reducers: {
    setFilterTarget(state, action: PayloadAction<QueryTarget>) {
      state.target = action.payload
      state.selectValues = {}
      state.rangeValues = {}
    },
    setFilterKeyword(state, action: PayloadAction<string>) {
      state.keyword = action.payload
    },
    setFilterSelectValue(
      state,
      action: PayloadAction<{ fieldKey: string; value: string }>
    ) {
      const { fieldKey, value } = action.payload
      state.selectValues[fieldKey] = value
    },
    setFilterRangeValue(
      state,
      action: PayloadAction<{
        fieldKey: string
        part: 'min' | 'max'
        value: string
      }>
    ) {
      const { fieldKey, part, value } = action.payload
      const prev = state.rangeValues[fieldKey] ?? { min: '', max: '' }
      state.rangeValues[fieldKey] = {
        ...prev,
        [part]: value,
      }
    },
    setFilterShape(state, action: PayloadAction<DrawnShapeItem | null>) {
      state.filterShape = action.payload
    },
    clearFilterShape(state) {
      state.filterShape = null
      state.filterDrawMode = null
    },
    setShapeOperator(state, action: PayloadAction<SpatialOperator>) {
      state.shapeOperator = action.payload
    },
    setFilterDrawMode(state, action: PayloadAction<SpatialShapeType | null>) {
      state.filterDrawMode = action.payload
    },
    commitFilterQuery(state, action: PayloadAction<AdvancedQueryPayload>) {
      state.requestNonce += 1
      state.committedQuery = {
        payload: action.payload,
        requestId: state.requestNonce,
      }
    },
    clearCommittedFilter(state) {
      state.committedQuery = null
    },
    resetAllFilters(state) {
      state.target = 'all'
      state.keyword = ''
      state.selectValues = {}
      state.rangeValues = {}
      state.filterShape = null
      state.shapeOperator = 'within'
      state.filterDrawMode = null
      state.committedQuery = null
    },
  },
})

export const {
  setFilterTarget,
  setFilterKeyword,
  setFilterSelectValue,
  setFilterRangeValue,
  setFilterShape,
  clearFilterShape,
  setShapeOperator,
  setFilterDrawMode,
  commitFilterQuery,
  clearCommittedFilter,
  resetAllFilters,
} = filterSlice.actions

export default filterSlice.reducer
