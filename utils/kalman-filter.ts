
export class KalmanFilter {
  private x: number;
  private P: number; 
  private readonly Q: number;
  private readonly R: number;

  constructor(initialValue: number, Q = 0.01, R = 0.1) {
    this.x = initialValue;
    this.P = 1.0;
    this.Q = Q;
    this.R = R;
  }

  update(measurement: number): number {
    const P_pred = this.P + this.Q;

    
    const K = P_pred / (P_pred + this.R); 
    this.x = this.x + K * (measurement - this.x);
    this.P = (1 - K) * P_pred;

    return this.x;
  }

  get value(): number {
    return this.x;
  }

  reset(value: number): void {
    this.x = value;
    this.P = 1.0;
  }
}
