Component({
  properties: {
    problem: { type: Object, value: {} },
    showStatus: { type: Boolean, value: true },
  },
  methods: {
    onTap() {
      this.triggerEvent('tap', { id: this.data.problem._id });
    },
  },
});
