import React from 'react'

export const routes = [
  {
    path: 'landing',
    component: React.lazy(() => import('../view/landing/Landing'))
  },
]
