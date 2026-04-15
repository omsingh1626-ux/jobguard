import React from 'react';

export default function StaticPageFrame({ page }) {
  return (
    <iframe
      title={page}
      src={`/static-pages/${page}`}
      style={{ width: '100%', minHeight: '100vh', border: '0', display: 'block' }}
    />
  );
}
