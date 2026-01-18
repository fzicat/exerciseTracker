import os
import json
import csv
from io import StringIO, BytesIO
from typing import List, Dict
from google.oauth2 import service_account
from googleapiclient.discovery import build
from googleapiclient.http import MediaIoBaseUpload, MediaIoBaseDownload
from googleapiclient.errors import HttpError


class DriveClient:
    """Google Drive client for reading and writing CSV files."""

    SCOPES = ['https://www.googleapis.com/auth/drive']
    CSV_FILENAME = 'exercise_log.csv'

    def __init__(self):
        """Initialize the Google Drive client with service account credentials."""
        self.service = None
        self._initialize_service()

    def _initialize_service(self):
        """Parse service account credentials from environment and build Drive service."""
        try:
            service_account_json = os.environ.get('GOOGLE_SERVICE_ACCOUNT')
            if not service_account_json:
                raise ValueError("GOOGLE_SERVICE_ACCOUNT environment variable not set")

            # Parse JSON string to dict
            credentials_dict = json.loads(service_account_json)

            # Create credentials from service account info
            credentials = service_account.Credentials.from_service_account_info(
                credentials_dict,
                scopes=self.SCOPES
            )

            # Build Drive API service
            self.service = build('drive', 'v3', credentials=credentials)

        except json.JSONDecodeError as e:
            raise ValueError(f"Failed to parse GOOGLE_SERVICE_ACCOUNT JSON: {e}")
        except Exception as e:
            raise RuntimeError(f"Failed to initialize Google Drive client: {e}")

    def _find_csv_file(self) -> str:
        """
        Search for the CSV file by name in Google Drive.

        Returns:
            File ID of the CSV file

        Raises:
            FileNotFoundError: If CSV file not found
            RuntimeError: If Drive API error occurs
        """
        try:
            query = f"name='{self.CSV_FILENAME}' and mimeType='text/csv' and trashed=false"
            results = self.service.files().list(
                q=query,
                spaces='drive',
                fields='files(id, name)',
                pageSize=1
            ).execute()

            files = results.get('files', [])

            if not files:
                raise FileNotFoundError(
                    f"CSV file '{self.CSV_FILENAME}' not found in Google Drive. "
                    "Please create the file and share it with the service account."
                )

            return files[0]['id']

        except HttpError as e:
            raise RuntimeError(f"Google Drive API error while searching for file: {e}")

    def read_csv(self) -> List[Dict[str, str]]:
        """
        Read and parse the CSV file from Google Drive.

        Returns:
            List of dictionaries, each representing a row in the CSV

        Raises:
            FileNotFoundError: If CSV file not found
            RuntimeError: If Drive API or CSV parsing error occurs
        """
        try:
            file_id = self._find_csv_file()

            # Download file content as bytes
            request = self.service.files().get_media(fileId=file_id)
            file_bytes = BytesIO()
            downloader = MediaIoBaseDownload(file_bytes, request)

            done = False
            while not done:
                status, done = downloader.next_chunk()

            # Decode bytes to string and parse CSV
            file_bytes.seek(0)
            file_content = StringIO(file_bytes.read().decode('utf-8'))
            csv_reader = csv.DictReader(file_content)

            # Convert to list of dicts, filtering out empty rows and None keys
            rows = []
            for row in csv_reader:
                # Skip rows where all values are empty
                if any(value.strip() for value in row.values() if value):
                    # Filter out None keys (from trailing commas in CSV)
                    clean_row = {k: v for k, v in row.items() if k is not None}
                    rows.append(clean_row)

            return rows

        except FileNotFoundError:
            raise
        except HttpError as e:
            raise RuntimeError(f"Google Drive API error while reading file: {e}")
        except csv.Error as e:
            raise RuntimeError(f"CSV parsing error: {e}")

    def write_csv(self, rows: List[Dict[str, str]]) -> None:
        """
        Write the entire CSV file to Google Drive (full rewrite).

        Args:
            rows: List of dictionaries to write to CSV

        Raises:
            FileNotFoundError: If CSV file not found
            RuntimeError: If Drive API or CSV writing error occurs
        """
        try:
            file_id = self._find_csv_file()

            # Define CSV headers (order matters)
            headers = ['Datetime', 'Exercise', 'Weight', 'Reps', 'Time', 'Distance', 'RIR']

            # Create CSV content in memory as string
            csv_string = StringIO()
            csv_writer = csv.DictWriter(csv_string, fieldnames=headers)
            csv_writer.writeheader()
            csv_writer.writerows(rows)

            # Convert to bytes for upload
            csv_bytes = BytesIO(csv_string.getvalue().encode('utf-8'))
            media = MediaIoBaseUpload(
                csv_bytes,
                mimetype='text/csv',
                resumable=True
            )

            self.service.files().update(
                fileId=file_id,
                media_body=media
            ).execute()

        except FileNotFoundError:
            raise
        except HttpError as e:
            raise RuntimeError(f"Google Drive API error while writing file: {e}")
        except Exception as e:
            raise RuntimeError(f"Error writing CSV: {e}")


# Singleton instance
_drive_client = None


def get_drive_client() -> DriveClient:
    """Get or create the singleton DriveClient instance."""
    global _drive_client
    if _drive_client is None:
        _drive_client = DriveClient()
    return _drive_client
