//! Coarse timing of the boot's parts for the native checks (`examples/bootprof.rs`). Off unless
//! `enable()` was called; a no-op on wasm (no clock there without the browser).

#[cfg(not(target_arch = "wasm32"))]
mod imp {
    use std::sync::atomic::{AtomicBool, Ordering};
    use std::sync::Mutex;
    static ON: AtomicBool = AtomicBool::new(false);
    static LOG: Mutex<Vec<(&'static str, f64)>> = Mutex::new(Vec::new());

    pub struct Span(Option<(&'static str, std::time::Instant)>);

    impl Drop for Span {
        fn drop(&mut self) {
            if let Some((n, t)) = self.0.take() {
                LOG.lock().unwrap().push((n, t.elapsed().as_secs_f64() * 1e3));
            }
        }
    }

    pub fn enable() {
        ON.store(true, Ordering::Relaxed);
    }

    pub fn span(name: &'static str) -> Span {
        Span(ON.load(Ordering::Relaxed).then(|| (name, std::time::Instant::now())))
    }

    pub fn take() -> Vec<(&'static str, f64)> {
        std::mem::take(&mut *LOG.lock().unwrap())
    }
}

#[cfg(target_arch = "wasm32")]
mod imp {
    pub struct Span;
    pub fn enable() {}
    #[inline]
    pub fn span(_: &'static str) -> Span {
        Span
    }
    pub fn take() -> Vec<(&'static str, f64)> {
        Vec::new()
    }
}

pub use imp::{enable, span, take, Span};
