import { createSelector } from '@reduxjs/toolkit'
import type { RootState } from '../../../app/store'
import { buildFormQueryPayload } from '../services/queryBuilder'

export const selectFilterState = (state: RootState) => state.filter
export const selectFilterTarget = (state: RootState) => state.filter.target
export const selectFilterKeyword = (state: RootState) => state.filter.keyword
export const selectFilterSelectValues = (state: RootState) =>
  state.filter.selectValues
export const selectFilterRangeValues = (state: RootState) =>
  state.filter.rangeValues
export const selectFilterShape = (state: RootState) => state.filter.filterShape
export const selectShapeOperator = (state: RootState) =>
  state.filter.shapeOperator
export const selectFilterDrawMode = (state: RootState) =>
  state.filter.filterDrawMode
export const selectCommittedFilterQuery = (state: RootState) =>
  state.filter.committedQuery

export const selectFilterQueryPayload = createSelector(
  [
    selectFilterTarget,
    selectFilterKeyword,
    selectFilterSelectValues,
    selectFilterRangeValues,
    selectFilterShape,
    selectShapeOperator,
  ],
  (target, keyword, selectValues, rangeValues, filterShape, shapeOperator) =>
    buildFormQueryPayload({
      target,
      keyword,
      selectValues,
      rangeValues,
      filterShape,
      shapeOperator,
    })
)

export const selectActiveRuleCount = createSelector(
  [selectFilterQueryPayload],
  (payload) => {
    let count = payload.conditions.length + payload.spatial.length
    if (payload.keyword) count += 1
    if (payload.target !== 'all') count += 1
    return count
  }
)
