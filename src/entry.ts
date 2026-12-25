const params = new URLSearchParams(window.location.search);

if (params.get('proof') === 'motifs') {
  void import('./components/MotifProofGallery').then((m) => m.mountMotifProofGallery());
} else {
  void import('./main');
}
