import {
  Component,
  OnInit,
  OnDestroy,
  ViewChild,
  ElementRef,
  AfterViewChecked,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { io, Socket } from 'socket.io-client';

interface Message {
  text: string;
  isUser: boolean;
  timestamp: Date;
}

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.scss'],
})
export class ChatComponent implements OnInit, OnDestroy, AfterViewChecked {
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;

  messages: Message[] = [];
  currentMessage: string = '';
  socket!: Socket;
  isLoading: boolean = false;
  isConnected: boolean = false;
  connectionError: string = '';

  ngOnInit() {
    this.connectToServer();
  }

  connectToServer() {
    try {
      this.socket = io('http://localhost:3000', {
        timeout: 5000,
        reconnection: true,
        reconnectionAttempts: 5,
        reconnectionDelay: 1000,
      });

      this.socket.on('connect', () => {
        console.log('Connected to server');
        this.isConnected = true;
        this.connectionError = '';
      });

      this.socket.on('connect_error', (error) => {
        console.error('Connection error:', error);
        this.isConnected = false;
        this.connectionError =
          'Failed to connect to server. Make sure your backend is running on port 3000.';
      });

      this.socket.on('disconnect', () => {
        console.log('Disconnected from server');
        this.isConnected = false;
      });

      this.socket.on('ai-response', (data) => {
        this.messages.push({
          text: data.response,
          isUser: false,
          timestamp: new Date(),
        });
        this.isLoading = false;
      });
    } catch (error) {
      console.error('Error creating socket connection:', error);
      this.connectionError =
        'Failed to create connection. Please check your network.';
    }
  }

  ngOnDestroy() {
    if (this.socket) {
      this.socket.disconnect();
    }
  }

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  sendMessage() {
    if (this.currentMessage.trim() && !this.isLoading && this.isConnected) {
      const userMessage: Message = {
        text: this.currentMessage,
        isUser: true,
        timestamp: new Date(),
      };

      this.messages.push(userMessage);
      this.socket.emit('ai-message', { prompt: this.currentMessage });
      this.currentMessage = '';
      this.isLoading = true;
    }
  }

  onKeyPress(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  retryConnection() {
    this.connectionError = '';
    this.connectToServer();
  }

  formatResponse(text: string): string {
    // If the response contains HTML, preserve it for rendering
    if (text.includes('<') && text.includes('>')) {
      // Decode HTML entities but keep the HTML structure
      let formattedText = text
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&amp;/g, '&')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&nbsp;/g, ' ')
        .replace(/&copy;/g, '©')
        .replace(/&reg;/g, '®')
        .replace(/&trade;/g, '™')
        .replace(/&hellip;/g, '...')
        .replace(/&mdash;/g, '—')
        .replace(/&ndash;/g, '–');

      return formattedText;
    }

    // If it's a simple text response, just return it
    return text;
  }

  private scrollToBottom(): void {
    try {
      this.messagesContainer.nativeElement.scrollTop =
        this.messagesContainer.nativeElement.scrollHeight;
    } catch (err) {}
  }
}
