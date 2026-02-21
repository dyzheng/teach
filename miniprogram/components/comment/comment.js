Component({
  properties: {
    comments: { type: Array, value: [] },
  },
  data: {
    inputText: '',
  },
  methods: {
    onInput(e) {
      this.setData({ inputText: e.detail.value });
    },
    submit() {
      if (!this.data.inputText.trim()) return;
      this.triggerEvent('submit', { content: this.data.inputText });
      this.setData({ inputText: '' });
    },
  },
});
