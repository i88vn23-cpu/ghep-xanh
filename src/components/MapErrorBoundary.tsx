import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
}

export default class MapErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('MapView crashed:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-sky-50 to-emerald-50">
          <div className="bg-white/90 rounded-2xl px-4 py-3 text-center shadow-lg mx-4 border border-slate-200">
            <p className="text-[13px] font-semibold text-slate-700">Không tải được bản đồ</p>
            <p className="text-[11px] text-slate-500 mt-0.5">Bạn vẫn có thể đặt chuyến đi bình thường.</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
