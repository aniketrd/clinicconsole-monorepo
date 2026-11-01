export const todayTopic = (hospitalId: string) => `h:${hospitalId}:today`;

export const sessionTopic = (hospitalId: string, sessionId: string) =>
  `h:${hospitalId}:session:${sessionId}`;
