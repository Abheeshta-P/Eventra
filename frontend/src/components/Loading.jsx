import React from 'react';
import '../loading-spinner.css';

function Loading({ className = '', fullScreen = true, size }) {
  return (
    <div
      className={`w-full flex justify-center items-center ${
        fullScreen ? 'min-h-screen' : 'h-full'
      } ${className}`}
    >
      <div
        className="container-spinner"
        style={size ? { '--uib-size': `${size}px` } : undefined}
      >
        <div className="half"></div>
        <div className="half"></div>
      </div>
    </div>
  );
}

export default Loading